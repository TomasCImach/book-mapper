import { describe, expect, it } from 'vitest'
import { bookModels, getFirstMappedChapter } from '../data/journey'
import { useMapStore } from './mapStore'

const state = useMapStore.getState

describe('chapter transport', () => {
  it('restarts every full route at its first mapped chapter and advances on the first tick', () => {
    for (const model of Object.values(bookModels)) {
      const last = model.chapters.at(-1)!.number
      const first = getFirstMappedChapter(model)
      state().setSelectedBookId(model.book.id)
      state().setSelectedChapter(last)
      state().setIsPlaying(true)
      expect(state().selectedChapter).toBe(first)
      expect(state().isPlaying).toBe(first < last)
      if (first < last) {
        state().nextChapter()
        expect(state().selectedChapter).toBe(first + 1)
      }
    }
  })

  it('resumes in place and stops at the last chapter, preserving the depth setting', () => {
    state().setSelectedBookId('genesis-joseph')
    state().toggleDepthExaggeration()
    state().setSelectedChapter(48)
    state().setIsPlaying(true)
    state().nextChapter()
    state().setIsPlaying(false)
    state().setIsPlaying(true)
    expect(state().selectedChapter).toBe(49)
    state().nextChapter()
    expect(state().isPlaying).toBe(false)
    state().setIsPlaying(true)
    expect(state().selectedChapter).toBe(37)
    expect(state().depthExaggerated).toBe(false)
  })
})
