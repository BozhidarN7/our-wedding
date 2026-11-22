import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="site-shell document-page">
      <p className="eyebrow">Грешка 404</p>
      <h1>Страницата не е намерена</h1>
      <p>Този адрес не води до страница от сватбената покана.</p>
      <Link className="button-primary" href="/">
        Обратно към поканата
      </Link>
    </main>
  );
}
