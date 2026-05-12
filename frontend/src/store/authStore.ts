import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Branch } from '../types/index'

export type UserRole = 'manager' | 'printing'

export interface AppUser {
  name: string
  pin: string
  branch: Branch
  branches: Branch[]
  role: UserRole
  allBranches: boolean
}

const USERS: AppUser[] = [
  { name: 'Pinky',  pin: '9810', branch: 'rs',   branches: ['rs', 'kk', 'raas'], role: 'manager',  allBranches: true  },
  { name: 'Amar',   pin: '5566', branch: 'rs',   branches: ['rs'],               role: 'printing', allBranches: false },
  { name: 'Preeti', pin: '9988', branch: 'kk',   branches: ['kk', 'raas'],       role: 'printing', allBranches: false },
  { name: 'Raas',   pin: '1010', branch: 'raas', branches: ['raas'],             role: 'manager',  allBranches: false },
]

interface AuthState {
  isLoggedIn: boolean
  branch: Branch | null
  branches: Branch[]
  role: UserRole | null
  userName: string | null
  allBranches: boolean
  login: (pin: string) => boolean
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isLoggedIn: false,
      branch: null,
      branches: [],
      role: null,
      userName: null,
      allBranches: false,

      login: (pin) => {
        const user = USERS.find((u) => u.pin === pin.trim())
        if (user) {
          set({
            isLoggedIn: true,
            branch: user.branch,
            branches: user.branches,
            role: user.role,
            userName: user.name,
            allBranches: user.allBranches,
          })
          return true
        }
        return false
      },

      logout: () =>
        set({
          isLoggedIn: false,
          branch: null,
          branches: [],
          role: null,
          userName: null,
          allBranches: false,
        }),
    }),
    { name: 'kk-auth' }
  )
)