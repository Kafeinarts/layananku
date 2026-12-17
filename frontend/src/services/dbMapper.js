/**
 * dbMapper.js — Konversi antara snake_case database dan camelCase frontend.
 *
 * Strategi: fetch dari DB → toApp() → state Vuex (camelCase)
 *           action save  → toDB()  → Supabase (snake_case)
 *
 * Ini memastikan seluruh komponen Vue tetap pakai camelCase konsisten
 * tanpa perlu mengubah semua dialog dan view.
 */

// ─── Customers ────────────────────────────────────────────────────────────────
export function customerToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    company: row.company || '',
    type: row.type || 'personal',
    category: row.category || 'Umum',
    email: row.email || '',
    phone: row.phone || '',
    address: row.address || '',
    notes: row.notes || '',
    status: row.status || 'active',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
export function customerToDB (data) {
  const out = {}
  if ('name' in data) out.name = data.name
  if ('company' in data) out.company = data.company ?? null
  if ('type' in data) out.type = data.type
  if ('category' in data) out.category = data.category
  if ('email' in data) out.email = data.email ?? null
  if ('phone' in data) out.phone = data.phone ?? null
  if ('address' in data) out.address = data.address ?? null
  if ('notes' in data) out.notes = data.notes ?? null
  if ('status' in data) out.status = data.status
  return out
}

// ─── Tickets ──────────────────────────────────────────────────────────────────
export function ticketToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    code: row.code,
    customerId: row.customer_id || '',
    subject: row.subject,
    description: row.description || '',
    channel: row.channel || 'portal',
    priority: row.priority || 'medium',
    status: row.status || 'open',
    assignee: row.assignee || '',
    dueDate: row.due_date || '',
    resolution: row.resolution || '',
    notes: Array.isArray(row.notes) ? row.notes : [],
    resolvedAt: row.resolved_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
export function ticketToDB (data) {
  const out = {}
  if ('customerId' in data) out.customer_id = data.customerId || null
  if ('subject' in data) out.subject = data.subject
  if ('description' in data) out.description = data.description ?? null
  if ('channel' in data) out.channel = data.channel
  if ('priority' in data) out.priority = data.priority
  if ('status' in data) out.status = data.status
  if ('assignee' in data) out.assignee = data.assignee ?? null
  if ('dueDate' in data) out.due_date = data.dueDate || null
  if ('resolution' in data) out.resolution = data.resolution ?? null
  if ('notes' in data) out.notes = data.notes
  if ('resolvedAt' in data) out.resolved_at = data.resolvedAt ?? null
  return out
}

// ─── Catalog ──────────────────────────────────────────────────────────────────
export function catalogToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type || 'product',
    sku: row.sku || '',
    category: row.category || 'Umum',
    unit: row.unit || 'pcs',
    price: Number(row.price) || 0,
    cost: Number(row.cost) || 0,
    stock: Number(row.stock) || 0,
    active: row.active !== false,
    description: row.description || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
export function catalogToDB (data) {
  const out = {}
  const fields = ['name', 'type', 'sku', 'category', 'unit', 'price', 'cost', 'stock', 'active', 'description']
  fields.forEach(f => { if (f in data) out[f] = data[f] })
  return out
}

// ─── Transactions ─────────────────────────────────────────────────────────────
export function transactionToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    invoice: row.invoice,
    customerId: row.customer_id || '',
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal) || 0,
    discount: Number(row.discount) || 0,
    tax: Number(row.tax) || 0,
    total: Number(row.total) || 0,
    paymentMethod: row.payment_method || 'cash',
    paidAmount: Number(row.paid_amount) || 0,
    changeAmount: Number(row.change_amount) || 0,
    notes: row.notes || '',
    cashier: row.cashier || '',
    createdAt: row.created_at
  }
}
export function transactionToDB (data) {
  const out = {}
  if ('customerId' in data) out.customer_id = data.customerId || null
  if ('items' in data) out.items = data.items
  if ('subtotal' in data) out.subtotal = data.subtotal
  if ('discount' in data) out.discount = data.discount
  if ('tax' in data) out.tax = data.tax
  if ('total' in data) out.total = data.total
  if ('paymentMethod' in data) out.payment_method = data.paymentMethod
  if ('paidAmount' in data) out.paid_amount = data.paidAmount
  if ('changeAmount' in data) out.change_amount = data.changeAmount
  if ('notes' in data) out.notes = data.notes ?? null
  if ('cashier' in data) out.cashier = data.cashier ?? null
  return out
}

// ─── Events ───────────────────────────────────────────────────────────────────
export function eventToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    date: row.date,
    startTime: row.start_time || '',
    endTime: row.end_time || '',
    allDay: !!row.all_day,
    category: row.category || 'other',
    description: row.description || '',
    location: row.location || '',
    color: row.color || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
export function eventToDB (data) {
  const out = {}
  if ('title' in data) out.title = data.title
  if ('date' in data) out.date = data.date
  if ('startTime' in data) out.start_time = data.startTime || null
  if ('endTime' in data) out.end_time = data.endTime || null
  if ('allDay' in data) out.all_day = !!data.allDay
  if ('category' in data) out.category = data.category
  if ('description' in data) out.description = data.description ?? null
  if ('location' in data) out.location = data.location ?? null
  if ('color' in data) out.color = data.color ?? null
  return out
}

// ─── Staff ────────────────────────────────────────────────────────────────────
export function staffToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    division: row.division || '',
    position: row.position || '',
    phone: row.phone || '',
    email: row.email || '',
    address: row.address || '',
    joinDate: row.join_date || '',
    status: row.status || 'active',
    photoUrl: row.photo_url || '',
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
export function staffToDB (data) {
  const out = {}
  if ('name' in data) out.name = data.name
  if ('division' in data) out.division = data.division ?? null
  if ('position' in data) out.position = data.position ?? null
  if ('phone' in data) out.phone = data.phone ?? null
  if ('email' in data) out.email = data.email ?? null
  if ('address' in data) out.address = data.address ?? null
  if ('joinDate' in data) out.join_date = data.joinDate ?? null
  if ('status' in data) out.status = data.status
  if ('photoUrl' in data) out.photo_url = data.photoUrl ?? null
  if ('notes' in data) out.notes = data.notes ?? null
  return out
}

// ─── Mitras ───────────────────────────────────────────────────────────────────
export function mitraToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type || 'business',
    company: row.company || '',
    jenis: row.jenis || '',
    usaha: row.usaha || '',
    phone: row.phone || '',
    email: row.email || '',
    address: row.address || '',
    status: row.status || 'prospect',
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
export function mitraToDB (data) {
  const out = {}
  const fields = ['name', 'type', 'company', 'jenis', 'usaha', 'phone', 'email', 'address', 'status', 'notes']
  fields.forEach(f => { if (f in data) out[f] = data[f] ?? null })
  return out
}

// ─── Projects ─────────────────────────────────────────────────────────────────
export function projectToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    code: row.code,
    name: row.name,
    mitraId: row.mitra_id || '',
    staffId: row.staff_id || '',
    type: row.type || '',
    status: row.status || 'proposal',
    startDate: row.start_date || '',
    endDate: row.end_date || '',
    description: row.description || '',
    features: Array.isArray(row.features) ? row.features : [],
    payments: Array.isArray(row.payments) ? row.payments : [],
    discount: Number(row.discount) || 0,
    taxPercent: Number(row.tax_percent) || 0,
    hostedBy: row.hosted_by || 'mitra',
    hosting: row.hosting || null,
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
export function projectToDB (data) {
  const out = {}
  if ('name' in data) out.name = data.name
  if ('mitraId' in data) out.mitra_id = data.mitraId || null
  if ('staffId' in data) out.staff_id = data.staffId || null
  if ('type' in data) out.type = data.type ?? null
  if ('status' in data) out.status = data.status
  if ('startDate' in data) out.start_date = data.startDate || null
  // ProjectDialog masih emit dueDate (bukan endDate) — terima keduanya
  if ('endDate' in data) out.end_date = data.endDate || null
  if ('dueDate' in data) out.end_date = data.dueDate || null
  if ('description' in data) out.description = data.description ?? null
  if ('features' in data) out.features = data.features
  if ('payments' in data) out.payments = data.payments
  if ('discount' in data) out.discount = Number(data.discount) || 0
  if ('taxPercent' in data) out.tax_percent = Number(data.taxPercent) || 0
  if ('hostedBy' in data) out.hosted_by = data.hostedBy
  if ('hosting' in data) out.hosting = data.hosting ?? null
  if ('notes' in data) out.notes = data.notes ?? null
  return out
}

// ─── Prospects ────────────────────────────────────────────────────────────────
export function prospectToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    company: row.company || '',
    phone: row.phone || '',
    email: row.email || '',
    interest: row.interest || '',
    status: row.status || 'new',
    source: row.source || '',
    notes: row.notes || '',
    followUpDate: row.follow_up_date || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
export function prospectToDB (data) {
  const out = {}
  if ('name' in data) out.name = data.name
  if ('company' in data) out.company = data.company ?? null
  if ('phone' in data) out.phone = data.phone ?? null
  if ('email' in data) out.email = data.email ?? null
  if ('interest' in data) out.interest = data.interest ?? null
  if ('status' in data) out.status = data.status
  if ('source' in data) out.source = data.source ?? null
  if ('notes' in data) out.notes = data.notes ?? null
  if ('followUpDate' in data) out.follow_up_date = data.followUpDate || null
  return out
}

// ─── Kanban Boards ────────────────────────────────────────────────────────────
export function boardToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    color: row.color || 'primary',
    sortOrder: row.sort_order ?? 0,
    columns: Array.isArray(row.columns) ? row.columns : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
export function boardToDB (data) {
  const out = {}
  if ('name' in data) out.name = data.name
  if ('color' in data) out.color = data.color
  if ('sortOrder' in data) out.sort_order = data.sortOrder
  if ('sort_order' in data) out.sort_order = data.sort_order
  if ('columns' in data) out.columns = data.columns
  return out
}

// ─── Kanban Tasks ─────────────────────────────────────────────────────────────
export function taskToApp (row) {
  if (!row) return null
  return {
    id: row.id,
    userId: row.user_id,
    boardId: row.board_id,
    column: row.column_id,       // frontend pakai "column" (kompatibel dengan kode lama)
    column_id: row.column_id,    // simpan juga versi snake_case untuk update DB
    title: row.title,
    description: row.description || '',
    deadline: row.deadline || '',
    todos: Array.isArray(row.todos) ? row.todos : [],
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
export function taskToDB (data) {
  const out = {}
  if ('boardId' in data) out.board_id = data.boardId
  if ('column' in data) out.column_id = data.column
  if ('column_id' in data) out.column_id = data.column_id
  if ('title' in data) out.title = data.title
  if ('description' in data) out.description = data.description ?? null
  if ('deadline' in data) out.deadline = data.deadline || null
  if ('todos' in data) out.todos = data.todos
  if ('sortOrder' in data) out.sort_order = data.sortOrder
  return out
}
