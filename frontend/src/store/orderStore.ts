import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Order } from '../types/index'
import { supabase } from '../lib/supabase'

interface OrderState {
  orders: Order[]
  loading: boolean
  addOrder: (order: Order) => Promise<void>
  updateOrder: (orderNo: string, updates: Partial<Order>) => void
  deleteOrder: (orderNo: string) => void
  getOrderByNo: (orderNo: string) => Order | undefined
  nextOrderNumber: (branch: string, orderType: string, prefix: string) => string
}

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      orders: [],
      loading: false,

      addOrder: async (order) => {
        set((state) => ({ orders: [...state.orders, order] }))
        const { error } = await supabase.from('orders').insert({
          order_number:  order.orderNo,
          branch_code:   order.branch,
          order_type:    order.orderType.toLowerCase().replace(' ', '_'),
          order_date:    order.date,
          delivery_date: order.delivery,
          customer_name: order.customer,
          signed_by:     order.signedBy,
          remarks:       order.remarks,
          total_pieces:  order.totalPcs,
        })
        if (error) console.error('Supabase order insert:', error)
      },

      updateOrder: (orderNo, updates) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.orderNo === orderNo ? { ...o, ...updates } : o
          ),
        })),

      deleteOrder: (orderNo) =>
        set((state) => ({
          orders: state.orders.filter((o) => o.orderNo !== orderNo),
        })),

      getOrderByNo: (orderNo) =>
        get().orders.find((o) => o.orderNo === orderNo),

      nextOrderNumber: (branch, orderType, prefix) => {
        const count =
          get().orders.filter(
            (o) => o.branch === branch && o.orderType === orderType
          ).length + 1
        return `${prefix}-${String(count).padStart(3, '0')}`
      },
    }),
    { name: 'kk-order-store' }
  )
)