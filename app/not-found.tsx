import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="detail">
      <h1>
        404<i>.</i>
      </h1>
      <p>This page could not be found.</p>
      <p>الصفحة دي مش موجودة.</p>
      <p>
        <Link href="/">Home</Link>
        {' · '}
        <Link href="/ar/">الرئيسية</Link>
      </p>
    </main>
  )
}
