import type { SceneSpec } from '../art/Scene'
import { load, save, uid } from './storage'
import { queueBook, queueDeleteBook } from './sync'

export interface BookPage {
  scene: SceneSpec
  text: string
  /** blocks used when the sentence was built with word blocks */
  tokens?: string[]
  mode?: 'blocks' | 'write'
}

export interface Cover {
  color: string
  sticker: string
  pattern: 'dots' | 'stars' | 'stripes' | 'none'
}

export interface Book {
  id: string
  title: string
  author: string
  theme: string
  pages: BookPage[]
  cover: Cover
  createdAt: number
  updatedAt: number
}

export const COVER_COLORS = ['#4f8df5', '#ff8a3d', '#b072f0', '#34c47c', '#ff6f91', '#2bb3a3', '#ffc93c', '#5a77c8']

export function loadBooks(): Book[] {
  return load<Book[]>('books', []).sort((a, b) => b.updatedAt - a.updatedAt)
}

export function getBook(id: string): Book | undefined {
  return loadBooks().find((b) => b.id === id)
}

export function saveBook(book: Book) {
  const books = load<Book[]>('books', []).filter((b) => b.id !== book.id)
  const saved = { ...book, updatedAt: Date.now() }
  books.push(saved)
  save('books', books)
  queueBook(saved)
}

export function deleteBook(id: string) {
  save(
    'books',
    load<Book[]>('books', []).filter((b) => b.id !== id),
  )
  queueDeleteBook(id)
}

export function newBook(theme: string, pages: BookPage[]): Book {
  return {
    id: uid(),
    title: '',
    author: '',
    theme,
    pages,
    cover: { color: COVER_COLORS[0], sticker: pages.flatMap((p) => p.scene.actors)[0]?.s ?? 'fox', pattern: 'stars' },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

/* -------- draft (story in progress) -------- */

export interface StoryDraft {
  bookId?: string
  theme: string
  pages: BookPage[]
  index: number
}

export function loadDraft(): StoryDraft | null {
  return load<StoryDraft | null>('draft', null)
}
export function saveDraft(d: StoryDraft | null) {
  save('draft', d)
}
