import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import arrow from '../../../assets/work-quote/arrow.svg'
import { quoteSettingsQuery, workTypesQuery } from '../../../queries/work-quote'
import { submitQuoteRequest } from '../../../services/work-quote'
import { defaultQuote, defaultWorkTypes, isQuoteContact, quoteCommentLimit, quoteContactLimit } from '../../../utils/work-quote'
import './home-work-quote.css'

function WorkTypes() {
  const { data = defaultWorkTypes } = useQuery(workTypesQuery)

  return (
    <section className="work-types" id="work-types" aria-labelledby="work-types-title">
      <h2 id="work-types-title">{data.title}</h2>
      <ul className="work-types-list" role="list">
        {data.items.map(({ slug, title }) => (
          <li key={slug}>
            <Link to="/work-types/$slug" params={{ slug }}>
              <span>{title}</span>
              <img src={arrow} width={24} height={24} alt="" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function QuoteForm() {
  const { data = defaultQuote } = useQuery(quoteSettingsQuery)
  const { settings } = data
  const [contact, setContact] = useState('')
  const [comment, setComment] = useState('')
  const [contactError, setContactError] = useState('')
  const contactField = useRef<HTMLInputElement>(null)
  const requestId = useRef<string | null>(null)
  const send = useMutation({
    mutationFn: submitQuoteRequest,
    onSuccess: () => {
      setContact('')
      setComment('')
      requestId.current = null
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (send.isPending) return
    const cleanedContact = contact.trim()
    if (!isQuoteContact(cleanedContact)) {
      setContactError('Укажите email или номер телефона.')
      contactField.current?.focus()
      return
    }
    setContactError('')
    requestId.current ??= crypto.randomUUID()
    send.mutate({ id: requestId.current, contact: cleanedContact, comment: comment.trim() })
  }

  return (
    <section className="home-quote" id="request" aria-labelledby="quote-title">
      <h2 id="quote-title">{settings.title}{settings.accent && <span>{' '}{settings.accent}</span>}</h2>
      <p className="home-quote-description">{settings.description}</p>
      <form className="home-quote-form" onSubmit={submit}>
        <fieldset disabled={send.isPending}>
          <label>
            <span className="sr-only">{settings.contactLabel}</span>
            <input ref={contactField} required type="text" maxLength={quoteContactLimit}
              autoCapitalize="none" autoCorrect="off" placeholder={settings.contactLabel} value={contact}
              aria-invalid={Boolean(contactError)} aria-describedby={contactError ? 'quote-contact-error' : undefined}
              onChange={(event) => {
                setContact(event.currentTarget.value)
                setContactError('')
                requestId.current = null
                send.reset()
              }} />
          </label>
          {contactError && <p className="home-quote-error" id="quote-contact-error" role="alert">{contactError}</p>}
          <label>
            <span className="sr-only">{settings.commentLabel}</span>
            <textarea maxLength={quoteCommentLimit} placeholder={settings.commentLabel} value={comment}
              onChange={(event) => {
                setComment(event.currentTarget.value)
                requestId.current = null
                send.reset()
              }} />
          </label>
          <button type="submit">{send.isPending ? 'Отправляем…' : settings.submitLabel}</button>
        </fieldset>
        {send.isError && <p className="home-quote-error" role="alert">{send.error.message}</p>}
        <p className="home-quote-status" role="status">{send.isSuccess ? 'Заявка отправлена.' : ''}</p>
      </form>
    </section>
  )
}

export function HomeWorkQuote() {
  return (
    <div className="home-work-quote">
      <div className="home-work-quote-inner">
        <WorkTypes />
        <QuoteForm />
      </div>
    </div>
  )
}
