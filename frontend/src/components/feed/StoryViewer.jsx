import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import PropTypes from 'prop-types'
import { useI18n } from '../../hooks/useI18n'
import { formatDate } from '../../utils/formatDate'
import Avatar from '../ui/Avatar'

const BUTTON = 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white/10 px-3 text-sm font-semibold text-white transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-violet-300 disabled:opacity-40'

function StoryViewer({ stories, activeStoryIndex, onChangeStory, onClose, onStorySeen, onDeleteStory, isDeletingStoryId }) {
  const story = stories[activeStoryIndex]
  if (!story?.slides.length) return null
  return <OpenStoryViewer story={story} activeStoryIndex={activeStoryIndex} storiesCount={stories.length} onChangeStory={onChangeStory} onClose={onClose} onStorySeen={onStorySeen} onDeleteStory={onDeleteStory} isDeletingStoryId={isDeletingStoryId} />
}

function OpenStoryViewer({ story, activeStoryIndex, storiesCount, onChangeStory, onClose, onStorySeen, onDeleteStory, isDeletingStoryId }) {
  const { locale, t } = useI18n()
  const rtl = locale === 'ar'
  const [selection, setSelection] = useState({ group: story.id, index: 0 })
  const index = selection.group === story.id ? selection.index : 0
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false)
  const [muted, setMuted] = useState(true)
  const [hidden, setHidden] = useState(() => document.hidden)
  const slide = story.slides[index] ?? story.slides[0]
  const dialog = useRef(null)
  const press = useRef(null)
  const trigger = useRef(document.activeElement)
  const author = slide.authorName || story.title
  const stopped = paused || held || hidden

  useEffect(() => {
    const element = dialog.current
    const previous = trigger.current
    const overflow = document.body.style.overflow
    const visibility = () => setHidden(document.hidden)
    if (element.showModal) element.showModal()
    else element.setAttribute('open', '')
    document.body.style.overflow = 'hidden'
    document.addEventListener('visibilitychange', visibility)
    return () => {
      if (element.close) element.close()
      else element.removeAttribute('open')
      document.body.style.overflow = overflow
      document.removeEventListener('visibilitychange', visibility)
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])

  function move(offset) {
    const next = index + offset
    if (next >= 0 && next < story.slides.length) setSelection({ group: story.id, index: next })
    else if (activeStoryIndex + offset >= 0 && activeStoryIndex + offset < storiesCount) onChangeStory(activeStoryIndex + offset)
    else onClose()
  }

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return
    press.current = { x: event.clientX, y: event.clientY, at: performance.now(), half: event.clientX < event.currentTarget.getBoundingClientRect().left + event.currentTarget.clientWidth / 2 }
    event.currentTarget.setPointerCapture(event.pointerId)
    setHeld(true)
  }

  function release(event) {
    const origin = press.current
    press.current = null
    setHeld(false)
    if (!origin) return
    const x = event.clientX - origin.x
    const y = event.clientY - origin.y
    if (y > 110 && y > Math.abs(x)) onClose()
    else if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y)) move((x < 0) !== rtl ? 1 : -1)
    else if (Math.abs(x) < 18 && Math.abs(y) < 18 && performance.now() - origin.at < 280) move(origin.half !== rtl ? -1 : 1)
  }

  return createPortal(
    <dialog ref={dialog} aria-label={t('story.viewerLabel')} dir={rtl ? 'rtl' : 'ltr'}
      className="yz-story-dialog" onCancel={event => { event.preventDefault(); onClose() }}
      onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
        event.preventDefault()
        move((event.key === 'ArrowRight') !== rtl ? 1 : -1)
      }}
    >
      <div className="yz-story-stage">
        <StoryMedia key={slide.id} slide={slide} stopped={stopped} muted={muted} index={index} slides={story.slides} onSeen={onStorySeen} onEnd={() => move(1)} gestures={{ onPointerDown: start, onPointerUp: release, onPointerCancel: () => { press.current = null; setHeld(false) } }} />
        <header className="yz-story-header">
          <Avatar name={author} src={slide.authorAvatar} size="sm" />
          <div className="min-w-0 flex-1">
            <p dir="auto" className="truncate text-sm font-semibold">{author}</p>
            <p className="text-xs text-violet-100/80">{slide.createdAt ? formatDate(slide.createdAt) : story.caption}</p>
          </div>
          <button type="button" className={BUTTON} aria-label={paused ? t('story.resume') : t('story.pause')} onClick={() => setPaused(!paused)}>{paused ? '▶' : 'Ⅱ'}</button>
          {slide.mediaKind === 'video' && <button type="button" className={BUTTON} aria-label={muted ? t('story.unmute') : t('story.mute')} onClick={() => setMuted(!muted)}>{muted ? '♩' : '♫'}</button>}
          <button type="button" className={BUTTON} aria-label={t('story.closeStories')} onClick={onClose}>×</button>
        </header>
        <footer className="yz-story-footer">
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={BUTTON} aria-label={t('story.previousStory')} onClick={() => move(-1)}>{rtl ? '→' : '←'}</button>
            {slide.isOwn && <span className="text-xs">{t(slide.viewsCount > 1 ? 'story.viewsCountPlural' : 'story.viewsCount', { count: slide.viewsCount ?? 0 })}</span>}
            <button type="button" className={BUTTON} aria-label={t('story.nextStory')} onClick={() => move(1)}>{rtl ? '←' : '→'}</button>
          </div>
          <div className="max-h-[28dvh] overflow-auto">
            {slide.mediaUrl && <p dir="auto" className="whitespace-pre-wrap break-words text-sm">{slide.body}</p>}
            {(slide.location || slide.tags?.length > 0) && <p dir="auto" className="mt-1 text-xs text-violet-100/80">{[slide.location, ...(slide.tags ?? []).map(tag => `#${tag}`)].filter(Boolean).join(' · ')}</p>}
            {slide.isOwn && slide.viewers?.length > 0 && <p dir="auto" className="mt-2 text-xs">{slide.viewers.slice(0, 6).map(viewer => viewer.name).join(' · ')}</p>}
          </div>
          {slide.isOwn && onDeleteStory && <button type="button" className={BUTTON} disabled={String(isDeletingStoryId) === String(slide.id)} onClick={() => onDeleteStory(slide)}>{t('common.delete')}</button>}
        </footer>
      </div>
    </dialog>, document.body)
}

function StoryMedia({ slide, stopped, muted, slides, index, onSeen, onEnd, gestures }) {
  const { t } = useI18n()
  const video = useRef(null)
  const seen = useRef(false)
  const [ready, setReady] = useState(!slide.mediaUrl)
  const [failed, setFailed] = useState(false)
  const [progress, setProgress] = useState(0)
  const isVideo = slide.mediaKind === 'video' && Boolean(slide.mediaUrl)

  useEffect(() => {
    if (ready && !failed && !stopped && !seen.current) {
      seen.current = true
      onSeen?.(slide)
    }
  }, [ready, failed, stopped, slide, onSeen])

  useEffect(() => {
    const element = video.current
    if (!element) return
    if (stopped) element.pause()
    else element.play().catch(() => {})
  }, [stopped])

  return <>
    <div aria-hidden="true" className="yz-story-progress">
      {slides.map((entry, position) => <div key={entry.id} className="flex-1 overflow-hidden rounded-full bg-white/25">
        {position <= index && <div className="h-full bg-violet-200"
          style={position < index ? { width: '100%' } : getProgressStyle(isVideo, progress, ready && !failed, stopped)}
          onAnimationEnd={position === index ? onEnd : undefined} />}
      </div>)}
    </div>
    <div className="yz-story-media" {...gestures}>
      {failed && <p role="alert" className="m-auto px-6 text-center">{t('post.mediaUnavailable')}</p>}
      {!failed && !slide.mediaUrl && <p dir="auto" className="m-auto max-h-[50dvh] overflow-auto whitespace-pre-wrap break-words px-8 text-center text-2xl font-semibold">{slide.body || slide.title}</p>}
      {!failed && slide.mediaUrl && (isVideo
        ? <video ref={video} src={slide.mediaUrl} muted={muted} playsInline preload="auto" onPlaying={() => setReady(true)}
            onTimeUpdate={({ currentTarget }) => setProgress(currentTarget.duration ? currentTarget.currentTime / currentTarget.duration : 0)}
            onEnded={onEnd} onError={() => setFailed(true)} aria-label={slide.title} />
        : <img src={slide.mediaUrl} alt={slide.title} onLoad={() => setReady(true)} onError={() => setFailed(true)} />)}
      {!ready && !failed && <span role="status" className="pointer-events-none absolute inset-0 grid place-items-center">{t('common.loading')}</span>}
    </div>
  </>
}

function getProgressStyle(isVideo, progress, ready, stopped) {
  if (isVideo) return { width: `${progress * 100}%` }
  return { width: 0, animationName: ready ? 'story-progress' : 'none', animationDuration: '5000ms', animationTimingFunction: 'linear', animationFillMode: 'forwards', animationPlayState: stopped ? 'paused' : 'running' }
}

const slideType = PropTypes.shape({
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  title: PropTypes.string, body: PropTypes.string, mediaUrl: PropTypes.string,
  mediaKind: PropTypes.string, authorName: PropTypes.string, authorAvatar: PropTypes.string,
  createdAt: PropTypes.string, location: PropTypes.string, tags: PropTypes.arrayOf(PropTypes.string),
  isOwn: PropTypes.bool, viewsCount: PropTypes.number, viewers: PropTypes.arrayOf(PropTypes.shape({ name: PropTypes.string })),
})
const storyType = PropTypes.shape({ id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]), title: PropTypes.string, caption: PropTypes.string, slides: PropTypes.arrayOf(slideType).isRequired })
const handlers = { activeStoryIndex: PropTypes.number, onChangeStory: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired, onStorySeen: PropTypes.func, onDeleteStory: PropTypes.func, isDeletingStoryId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]) }
StoryViewer.propTypes = { stories: PropTypes.arrayOf(storyType).isRequired, ...handlers }
OpenStoryViewer.propTypes = { story: storyType.isRequired, storiesCount: PropTypes.number.isRequired, ...handlers }
StoryMedia.propTypes = { slide: slideType.isRequired, slides: PropTypes.arrayOf(slideType).isRequired, index: PropTypes.number.isRequired, stopped: PropTypes.bool.isRequired, muted: PropTypes.bool.isRequired, onSeen: PropTypes.func, onEnd: PropTypes.func.isRequired, gestures: PropTypes.object.isRequired }

export default StoryViewer
