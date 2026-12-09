// src/admin/components/AdminTopbar.tsx
'use client'

export default function AdminTopbar({ title }: { title: string }) {
  return (
    <div className="fn-topbar">
      <div className="fn-tbt">{title}</div>
      <div className="fn-tbs">
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#7B6FA0" strokeWidth="1.5">
          <circle cx="7" cy="7" r="4.5"/><path d="M10 10l3.5 3.5"/>
        </svg>
        <input placeholder="Search anything..." />
      </div>
      <button className="bot">Export</button>
      <button className="bpr">+ Add New</button>
    </div>
  )
}
