// Student dashboard → Home (/student/dashboard). Scidart (the owner, 2026-12-12): minimal, only the
// main things, one column: the welcome, Continue (the course to pick up), the person's courses as
// simple rows with their progress, their Scidart Skills with progress (the owner, 2026-12-14), and
// what's coming up (only when something is). Saved, notes, insights, the community and new courses
// each keep their own screen in the dashboard menu.
// Everything on it is the platform's, except My skills:
//   - the person's courses with progress (GET /api/v1/learn/my-courses): Continue and My courses;
//   - My skills: the live skills (src/theme/content/skills.ts) with the person's progress, which
//     each skill saves to the site's own backend (GET /site-api/skills, src/server/routes/skills.ts);
//   - Coming up: their bookings and event dates (GET /me/bookings, when=upcoming) and the live
//     lessons of their open courses still to come (each course's state and outline, the reads
//     Calendar makes and keeps).
import { useMemo, useState } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import { AppBar, AppButton, AppCover, AppIcon, AppIconTile, AppSectionHead, Skeleton } from '@/design-system'
import { lessonHref, myCourseToLibrary } from '@data/learn-api'
import { localTimes } from '@/components/product/time.js'
import { courseDates, upcomingSessions } from '@data/account-api'
import { learnStateQuery, myCoursesQuery, outlineQuery } from '../../../portal/queries'
import { myBookingsListQuery } from '@data/schedule-api'
import { mySkillProgressQuery } from '@data/skills-progress.js'
import { skills as SKILLS } from '@/content/skills'
import './home.css'

const at = (iso) => (iso ? Date.parse(iso) || 0 : 0)
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

// The person's courses as Home reads them. Ongoing = started and not finished (a lesson done or
// time spent in it), the platform's own rule for `GET /learn/me/stats` `inProgress`, so the list
// matches the tile: courses a membership opens that the person never touched are not "ongoing".
// The most recently active first.
const started = (r) => r.lib.status === 'in-progress' || (r.lib.status === 'not-started' && Boolean(r.course.progress.lastActivityAt))
function homeRows(courses) {
  const rows = (courses || []).map((c) => ({ course: c, lib: myCourseToLibrary(c) }))
  const open = rows
    .filter((r) => r.lib.status === 'in-progress' || r.lib.status === 'not-started')
    .sort((a, b) => at(b.course.progress.lastActivityAt) - at(a.course.progress.lastActivityAt))
  const ongoing = open.filter(started)
  // Resume where they were; with nothing started yet, the first course they can open.
  const resume = ongoing[0] || open[0] || null
  // My courses: the ones they're taking first, then the rest they can open.
  const list = [...ongoing, ...open.filter((r) => !started(r))]
  return { list, resume }
}

function ContinueCard({ row }) {
  const { course, lib } = row
  const lesson = course.progress.nextLesson || course.progress.lastLesson
  if (!lesson) return null
  const { completed, total } = course.progress
  return (
    <a href={lessonHref(course.slug, lesson.key)} className="dh-resume">
      <AppCover title={course.title} className="dh-resume-thumb" play />
      <span className="dh-resume-text">
        <span className="dh-resume-kicker">{lib.status === 'not-started' ? 'Start' : 'Continue'} · {course.title}</span>
        <span className="dh-resume-title">{lesson.title}</span>
        <span className="dh-resume-progress">
          <AppBar value={lib.percent} label={`${lib.percent}% complete`} className="dh-resume-bar" />
          <span>{lib.percent}% · {completed} of {plural(total, 'lesson')}</span>
        </span>
      </span>
      <span className="dh-resume-btn">{lib.status === 'not-started' ? 'Start' : 'Resume'} <AppIcon name="arrow-right" size={17} /></span>
    </a>
  )
}

const MONTH = (t) => new Date(t).toLocaleDateString('en-GB', { month: 'short' }).toUpperCase()
const DAY_N = (t) => String(new Date(t).getDate()).padStart(2, '0')

const MY_MAX = 5

// The person's courses as plain rows: cover, title, progress, one action.
function MyCourses({ rows }) {
  return (
    <section aria-labelledby="dh-mine">
      <AppSectionHead id="dh-mine" title="My courses" action={rows.length > MY_MAX ? { label: 'See all', href: '/student/dashboard/products' } : undefined} />
      {rows.length ? (
        <ul className="dh-list dh-rows">
          {rows.slice(0, MY_MAX).map(({ course, lib }) => (
            <li key={course.id}>
              <a className="dh-row" href={lib.href}>
                <AppCover title={course.title} className="dh-row-cover" />
                <span className="dh-row-text">
                  <span className="dh-row-title">{course.title}</span>
                  <span className="dh-row-progress"><AppBar value={lib.percent} label={`${lib.percent}% complete`} /><span>{lib.percent}%</span></span>
                </span>
                <span className="dh-row-go">{lib.status === 'not-started' ? 'Start' : 'Continue'}<AppIcon name="arrow-right" size={16} /></span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className="app-card dh-empty">
          <AppIconTile icon="video" />
          <div><p className="dh-empty-title">No courses yet</p><p>Courses you join show here, so you can pick up where you left off.</p></div>
          <AppButton href="/courses">Explore courses</AppButton>
        </div>
      )}
    </section>
  )
}

// My skills: every live skill (an `href` in content/skills.ts) with the person's progress in it,
// the ones they worked on most recently first. A skill they finished offers Review; one they
// started goes back to the lesson they were on.
const LIVE_SKILLS = SKILLS.filter((s) => s.href)
function skillRows(items) {
  const mine = new Map((items || []).map((it) => [it.skillSlug, it]))
  return LIVE_SKILLS.map((skill) => {
    const it = mine.get(skill.slug) || null
    const total = it?.totalLessons || 0
    const done = it ? Math.min(it.doneCount, total) : 0
    const percent = total ? Math.round((100 * done) / total) : 0
    const finished = Boolean(it) && total > 0 && done >= total
    const href = it?.lastLessonId && !finished ? `${skill.href}#${it.lastLessonId}` : skill.href
    return { skill, it, total, done, percent, finished, href }
  }).sort((a, b) => at(b.it?.updatedAt) - at(a.it?.updatedAt))
}

function MySkills() {
  const progress = useQuery(mySkillProgressQuery)
  if (!LIVE_SKILLS.length) return null
  const rows = skillRows(progress.data)
  return (
    <section aria-labelledby="dh-skills">
      <AppSectionHead id="dh-skills" title="My skills" action={{ label: 'Browse courses', href: '/courses' }} />
      {progress.isPending ? (
        <div className="dh-rows">{rows.map((r) => <Skeleton key={r.skill.slug} height={72} radius="12px" />)}</div>
      ) : (
        <ul className="dh-list dh-rows">
          {rows.map(({ skill, it, total, done, percent, finished, href }) => (
            <li key={skill.slug}>
              <a className="dh-row" href={href}>
                <img src={skill.image} alt="" className="dh-row-cover dh-skill-cover" loading="lazy" width="96" height="54" />
                <span className="dh-row-text">
                  <span className="dh-row-title">{skill.title}</span>
                  {it ? (
                    <span className="dh-row-progress">
                      <AppBar value={percent} label={`${percent}% complete`} />
                      <span>{percent}% · {done} of {plural(total, 'lesson')}</span>
                    </span>
                  ) : (
                    <span className="dh-row-progress dh-skill-meta">
                      {progress.isError ? 'Your progress couldn’t be loaded just now.' : `Not started · about ${skill.minutes} min`}
                    </span>
                  )}
                  {it?.lastLessonTitle && !finished && <span className="dh-skill-last">Last: {it.lastLessonTitle}</span>}
                </span>
                <span className="dh-row-go">{finished ? 'Review' : it ? 'Continue' : 'Start'}<AppIcon name="arrow-right" size={16} /></span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// What's coming up; drawn only when something is (Home stays short otherwise).
function UpcomingSessions({ sessions }) {
  const [now] = useState(() => Date.now())
  return (
    <section className="app-card dh-panel" aria-labelledby="dh-sessions">
      <div className="dh-panel-head">
        <h2 id="dh-sessions">Coming up</h2>
        <a href="/student/dashboard/calendar">Calendar</a>
      </div>
      {(
        <ul className="dh-panel-list dh-list">
          {sessions.map((s) => (
            <li key={s.id} className="dh-session">
              <span className="dh-session-date" aria-hidden="true"><span>{MONTH(s.start)}</span><b>{DAY_N(s.start)}</b></span>
              <span className="dh-session-text">
                <span className="dh-session-title">{s.title}</span>
                <span className="dh-session-meta">
                  <time className="sg-sr" dateTime={new Date(s.start).toISOString()}>{new Date(s.start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, </time>
                  {localTimes(s.start, s.end)} · {s.start <= now ? 'Now' : s.label}
                </span>
              </span>
              <AppButton href={s.href} size="sm" aria-label={`${s.join} ${s.title}`}>{s.join}</AppButton>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// What's coming up: the event dates they registered for and their appointment bookings (the
// platform's `when=upcoming` lists), and the live lessons still to come in their open courses
// (Calendar's reads, kept between them). The count is the platform's: the two lists' totals plus
// the live lessons the courses' outlines date.
const COURSE_MAX = 24
const PANEL_MAX = 5
function useUpcomingSessions(courses) {
  const open = (courses || []).filter((c) => c.access?.open).slice(0, COURSE_MAX)
  const states = useQueries({ queries: open.map((c) => learnStateQuery(c.id)) })
  const outlines = useQueries({ queries: open.map((_, i) => ({ ...outlineQuery(states[i]?.data?.releaseId || ''), enabled: Boolean(states[i]?.data?.releaseId) })) })
  const booked = useQuery(myBookingsListQuery('upcoming'))
  const [now] = useState(() => Date.now())
  const stamp = [open.map((c) => c.id).join(), states.map((q) => q.dataUpdatedAt).join(), outlines.map((q) => q.dataUpdatedAt).join(), booked.dataUpdatedAt].join('|')
  const lessons = useMemo(
    () => upcomingSessions(open.flatMap((c, i) => courseDates(c, states[i]?.data, outlines[i]?.data)), now, 500),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stamp, now]
  )
  const sessions = useMemo(() => {
    const dated = (booked.data || [])
      .filter((it) => it.status !== 'Cancelled' && it.end > now)
      .map((it) => ({ id: it.id, title: it.title, start: it.start, end: it.end, href: it.href, label: it.kind === 'event' ? 'Event' : 'Session', join: 'Open' }))
    return [...dated, ...lessons.map((l) => ({ ...l, label: 'Live', join: 'Join' }))].sort((a, b) => a.start - b.start).slice(0, PANEL_MAX)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, lessons, now])
  return { sessions }
}

function HomeSkeleton() {
  return (
    <div className="dh" aria-busy="true" aria-label="Loading your dashboard">
      <section className="dh-intro">
        <div className="dh-head"><div><Skeleton width="280px" height={32} /><Skeleton width="320px" /></div><Skeleton width="min(480px, 100%)" height={70} radius="12px" /></div>
      </section>
      <div className="dh-rows">{[0, 1, 2].map((i) => <Skeleton key={i} height={72} radius="12px" />)}</div>
    </div>
  )
}

export default function DashboardHome() {
  const courses = useQuery(myCoursesQuery)
  const { list, resume } = homeRows(courses.data)
  const upcoming = useUpcomingSessions(courses.data)

  if (courses.isPending) return <HomeSkeleton />

  return (
    <div className="dh dh-min">
      <section aria-labelledby="dh-welcome" className="dh-intro">
        <div className="dh-head">
          {/* No welcome line (the owner, 2026-12-13): the page's heading is for screen readers only. */}
          <h1 id="dh-welcome" className="sg-sr">Dashboard</h1>
          {resume && <ContinueCard row={resume} />}
        </div>
        {courses.isError && (
          <div className="app-card dh-error" role="alert">
            <AppIconTile icon="video" tone="danger" />
            <div><p className="dh-empty-title">We couldn’t load your courses</p><p>{courses.error?.message || 'This is on our side. Nothing you’ve done is lost.'}</p></div>
            <AppButton onClick={() => courses.refetch()} disabled={courses.isFetching}>{courses.isFetching ? 'Trying again…' : 'Try again'}</AppButton>
          </div>
        )}
      </section>

      {!courses.isError && <MyCourses rows={list} />}
      <MySkills />
      {upcoming.sessions.length > 0 && <UpcomingSessions sessions={upcoming.sessions} />}
    </div>
  )
}
