import { useEffect } from 'react'
import { useAuth } from './auth'
import { MentorShell } from './layout/MentorShell'
import { StudentShell } from './layout/StudentShell'
import Home from './pages/Home'
import Kit from './pages/Kit'
import Landing from './pages/landing/Landing'
import Login from './pages/Login'
import Analytics from './pages/management/Analytics'
import Assign from './pages/management/Assign'
import ProjectView from './pages/management/ProjectView'
import Showcase from './pages/management/Showcase'
import MentorNotifications from './pages/mentor/Notifications'
import Queue from './pages/mentor/Queue'
import Review from './pages/mentor/Review'
import Profile from './pages/Profile'
import Notifications from './pages/student/Notifications'
import Certificate from './pages/student/Certificate'
import PitchPage from './pages/student/pitch/PitchPage'
import ProjectPage from './pages/student/project/ProjectPage'
import AssistantPage from './pages/student/assistant/AssistantPage'
import ProjectForm from './pages/student/ProjectForm'
import Projects from './pages/student/Projects'
import Stub from './pages/Stub'
import { navigate, usePath } from './router/hash'

/** Чужой или неизвестный адрес для роли ведёт на её главный раздел. */
function useRedirect(known: boolean, home: string) {
  useEffect(() => {
    if (!known) navigate(home, { replace: true })
  }, [known, home])
}

function StudentApp({ path }: { path: string }) {
  const known = path.startsWith('/student/')
  useRedirect(known, '/student/projects')
  if (!known) return null

  let page = <Projects />
  const edit = path.match(/^\/student\/projects\/([^/]+)\/edit$/)
  const pitch = path.match(/^\/student\/projects\/([^/]+)\/pitch$/)
  const cert = path.match(/^\/student\/projects\/([^/]+)\/certificate$/)
  const detail = path.match(/^\/student\/projects\/([^/]+)$/)
  if (path === '/student/projects/new') page = <AssistantPage />
  else if (path === '/student/projects/new/form') page = <ProjectForm />
  else if (pitch) page = <PitchPage projectId={pitch[1]} />
  else if (cert) page = <Certificate projectId={cert[1]} />
  else if (edit) page = <ProjectForm projectId={edit[1]} />
  else if (detail) page = <ProjectPage projectId={detail[1]} />
  else if (path.startsWith('/student/notifications')) page = <Notifications />
  else if (path.startsWith('/student/profile')) page = <Profile />
  return (
    <StudentShell path={path} wide={path === '/student/projects' ? 'lg' : (detail || pitch) && !path.startsWith('/student/projects/new') ? 'xl' : undefined}>
      {page}
    </StudentShell>
  )
}

function MentorApp({ path }: { path: string }) {
  const known = path.startsWith('/mentor/')
  useRedirect(known, '/mentor/queue')
  if (!known) return null

  const review = path.match(/^\/mentor\/review\/([^/]+)$/)
  let page = <Queue />
  if (review) page = <Review projectId={review[1]} />
  else if (path.startsWith('/mentor/notifications')) page = <MentorNotifications />
  else if (path.startsWith('/mentor/profile')) page = <Profile />
  return <MentorShell path={path}>{page}</MentorShell>
}

function ManagementApp({ path }: { path: string }) {
  const known = path.startsWith('/management/')
  useRedirect(known, '/management/analytics')
  if (!known) return null

  let page = <Analytics />
  const view = path.match(/^\/management\/showcase\/([^/]+)$/)
  if (view) page = <ProjectView projectId={view[1]} />
  else if (path.startsWith('/management/showcase')) page = <Showcase />
  else if (path.startsWith('/management/assign')) page = <Assign />
  else if (path.startsWith('/management/profile')) page = <Profile />
  return (
    <MentorShell path={path} role="management">
      {page}
    </MentorShell>
  )
}

export default function App() {
  const { user } = useAuth()
  const path = usePath()

  if (path === '/kit') return <Kit />
  if (path === '/landing') return <Landing />
  if (path === '/external') return <Stub />
  // Без входа корень сайта это рекламная страница, остальные адреса ведут на вход
  if (!user) return path === '/' ? <Landing /> : <Login />
  if (user.role === 'STUDENT') return <StudentApp path={path} />
  if (user.role === 'MENTOR') return <MentorApp path={path} />
  if (user.role === 'MANAGEMENT') return <ManagementApp path={path} />
  return <Home />
}
