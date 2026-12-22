import type { ReactNode } from 'react'

/** Words beside other text, marked with the language they are in; `undefined` leaves them unmarked. */
export function InLanguage({
  language,
  children,
}: {
  language: string | undefined
  children: string
}): ReactNode {
  return language === undefined ? children : <span lang={language}>{children}</span>
}
