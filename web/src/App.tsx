import { useEffect } from 'react'
import { useAuth } from './auth'
import { StudentShell } from './layout/StudentShell'
import Home from './pages/Home'
import Kit from './pages/Kit'
import Login from './pages/Login'
import Notifications from './pages/student/Notifications'
import Profile from './pages/student/Profile'
import ProjectPage from './pages/student/project/ProjectPage'
import ProjectForm from './pages/student/ProjectForm'
import Projects from './pages/student/Projects'
import Stub from './pages/Stub'
import { navigate, usePath } from './router/hash'

const STUDENT_HOME = '/student/projects'

function StudentApp({ path }: { path: string }) {
  // Любой путь вне /student ведёт на «Проекты».
  const known = path.startsWith('/student/')
  useEffect(() => {
    if (!known) navigate(STUDENT_HOME, { replace: true })
  }, [known])
  if (!known) return null

  let page = <Projects />
  const edit = path.match(/^\/student\/projects\/([^/]+)\/edit$/)
  const detail = path.match(/^\/student\/projects\/([^/]+)$/)
  if (path === '/student/projects/new') page = <ProjectForm />
  else if (edit) page = <ProjectForm projectId={edit[1]} />
  else if (detail) page = <ProjectPage projectId={detail[1]} />
  else if (path.startsWith('/student/notifications')) page = <Notifications />
  else if (path.startsWith('/student/profile')) page = <Profile />
  return <StudentShell path={path}>{page}</StudentShell>
}

export default function App() {
  const { user } = useAuth()
  const path = usePath()

  if (path === '/kit') return <Kit />
  if (path === '/landing' || path === '/external') return <Stub />
  if (!user) return <Login />
  if (user.role === 'STUDENT') return <StudentApp path={path} />
  return <Home />
}
