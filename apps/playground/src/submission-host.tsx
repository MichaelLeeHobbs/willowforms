import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SubmissionExample } from '../../../examples/usage.js'
import { exampleDocument } from './examples/index.js'

// Hosts `examples/usage.tsx` for the browser suite: `?example=<id>` names the form.
const id = new URLSearchParams(window.location.search).get('example') ?? 'job-application'
const document = exampleDocument(id)
const container = window.document.getElementById('host')
if (!document || !container) throw new Error('No form to host')

createRoot(container).render(
  <StrictMode>
    <SubmissionExample document={document} save={() => Promise.resolve()} />
  </StrictMode>,
)
