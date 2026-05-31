import type { PasswordManagerAPI } from '../shared/types'

declare global {
  interface Window {
    api: PasswordManagerAPI
  }
}
