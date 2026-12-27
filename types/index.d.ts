/** How a chat stands: `news`, `waiting` and `failed` are the yellow ones. */
export type ChatState = 'news' | 'waiting' | 'failed' | 'working' | 'idle'

export type Chat = {
  id: string
  title: string
  project: string
  state: ChatState
  link: string
  isHere: boolean
  /** Which of the Aura objects and accents its project holds. */
  look: number
}

export type Board = { chats: Chat[]; error: string | null; isLoaded: boolean }

declare module 'claude-code' {
  interface PluginState {
    'chat-attive': { board: Shaped<Board> }
  }
}
