// Privacy Policy and Terms of Use: the text lives in Supabase (public.legal_documents), so it can
// be updated without deploying the site. The copy built into the page is shown until the
// server answers, and stays if it can't be reached.
(() => {
  const article = document.querySelector('article.prose[data-legal]');
  if (!article) return;
  const slug = article.dataset.legal;
  const SUPABASE = 'https://dsagxtpwzpswoaezjohs.supabase.co';
  const KEY = 'sb_publishable__NVgN1F372VSB5634lLCsA_65o55qZh'; // public, read-only key

  const fmt = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  fetch(`${SUPABASE}/rest/v1/legal_documents?slug=eq.${encodeURIComponent(slug)}&select=title,lead,body_html,updated_on`, {
    headers: { apikey: KEY, Accept: 'application/json' },
  })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(([doc]) => {
      if (!doc?.body_html) return;
      article.innerHTML = doc.body_html;
      const lead = document.querySelector('.legal-hero .lead');
      if (lead && doc.lead) lead.textContent = doc.lead;
      const updated = document.querySelector('.legal-hero .updated');
      if (updated && doc.updated_on) updated.textContent = `Last updated: ${fmt(doc.updated_on)}`;

      // Rebuild the table of contents, keeping the short labels the page already had.
      const list = document.querySelector('.toc ol');
      if (list) {
        const labels = new Map([...list.querySelectorAll('a')].map((a) => [a.getAttribute('href').slice(1), a.textContent]));
        list.replaceChildren(
          ...[...article.querySelectorAll('section[id]')].map((s) => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = `#${s.id}`;
            a.textContent = labels.get(s.id) || s.querySelector('h2')?.textContent || s.id;
            li.append(a);
            return li;
          })
        );
      }
      if (typeof fillEmails === 'function') fillEmails(article);
      if (typeof setupToc === 'function') setupToc();
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    })
    .catch(() => {});
})();
