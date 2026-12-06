import { memo } from 'react'
import { StairMark } from '../../../ui'
import { fitOf, type Slide } from './deck'
import styles from './pitch.module.css'

/** Один слайд 16:9. Размеры в долях ширины, поэтому один и тот же вид в предпросмотре и на печати. */
export const SlideView = memo(function SlideView({ slide, index, total, brand }: { slide: Slide; index: number; total: number; brand: string }) {
  const fit = fitOf(slide.lines)
  if (slide.dark) {
    return (
      <section className={`${styles.slide} ${styles.slideDark}`} aria-label={slide.title}>
        <StairMark size={56} className={styles.slideMark} />
        <h2 className={styles.slideCover}>{slide.title}</h2>
        <div className={styles.slideLead}>
          {slide.lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      </section>
    )
  }
  return (
    <section className={styles.slide} aria-label={slide.title}>
      <span className={styles.slideBar} aria-hidden="true" />
      <h2 className={styles.slideTitle}>{slide.title}</h2>
      <ul className={`${styles.slideBody} ${styles[`fit_${fit}`]}`}>
        {slide.lines.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      <footer className={styles.slideFoot}>
        <span>{brand}</span>
        <span className="tabular">{index + 1} / {total}</span>
      </footer>
    </section>
  )
})
