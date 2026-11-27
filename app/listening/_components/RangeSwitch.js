'use client'
import { useState } from 'react'

/**
 * Range chips over lists that all came with the page: picking one swaps the
 * list in place (no request, no reload). tabs: [{ key, label, content }].
 */
export function RangeSwitch({ tabs, initial }) {
  const [key, setKey] = useState(tabs.some((t) => t.key === initial) ? initial : tabs[0]?.key)
  return (
    <>
      <div className='mt-6 flex gap-1.5 overflow-x-auto no-scrollbar max-w-full' role='tablist'>
        {tabs.map((t) => (
          <button
            key={t.key}
            type='button'
            role='tab'
            className='chip'
            aria-selected={t.key === key}
            aria-current={t.key === key ? 'true' : undefined}
            onClick={() => setKey(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role='tabpanel'>{tabs.find((t) => t.key === key)?.content}</div>
    </>
  )
}
