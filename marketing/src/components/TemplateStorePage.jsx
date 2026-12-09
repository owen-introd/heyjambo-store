import { useEffect, useMemo } from 'react';
import { ONBOARDING_URL, PLAYBOOK_URL } from '../config/site';
import { TEMPLATE_STORE_ITEMS } from '../data/templateStore';

function buildTemplateUrl(slug) {
  return `${PLAYBOOK_URL}/${slug}`;
}

export default function TemplateStorePage({ slug = null }) {
  useEffect(() => {
    document.title = 'FoundersNest Template Store';
  }, []);

  const featuredTemplate = useMemo(() => {
    if (!slug) return null;
    return TEMPLATE_STORE_ITEMS.find((template) => template.slug === slug) || null;
  }, [slug]);

  const sections = useMemo(() => {
    const grouped = new Map();
    for (const template of TEMPLATE_STORE_ITEMS) {
      const key = template.section;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(template);
    }
    return [...grouped.entries()];
  }, []);

  return (
    <>
      <main className="template-store-page">
        <section className="section playbook-section">
          <div className="section-inner">
            <div className="template-store-hero reveal visible">
              <div>
                <div className="playbook-tag">Template Store</div>
                <div className="playbook-title">
                  {featuredTemplate
                    ? `${featuredTemplate.name}`
                    : 'Startup funding templates that help you ship applications faster'}
                </div>
                <div className="playbook-desc">
                  FoundersNest gives founders fillable funding templates for KPI tracking,
                  compliance, mission building, accelerator applications, and post-award
                  reporting. Use one template when you need it, or work from the full library.
                </div>
                <div className="playbook-btns">
                  <a href={ONBOARDING_URL} className="btn-white" target="_blank" rel="noopener">
                    Start free
                  </a>
                  <a href={PLAYBOOK_URL} className="btn-ghost-white">
                    Open full store
                  </a>
                </div>
              </div>
              <div className="template-store-summary">
                <div className="template-store-summary-row">
                  <span>Templates</span>
                  <strong>{TEMPLATE_STORE_ITEMS.length}</strong>
                </div>
                <div className="template-store-summary-row">
                  <span>Starting at</span>
                  <strong>$9.99</strong>
                </div>
                <div className="template-store-summary-row">
                  <span>Full library</span>
                  <strong>$89.99</strong>
                </div>
                <div className="template-store-summary-row">
                  <span>Included in Funded</span>
                  <strong>$99.99/mo</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" style={{ background: 'var(--surface)' }}>
          <div className="section-inner">
            <div className="template-store-header reveal visible">
              <div className="section-eyebrow">// TEMPLATE LIBRARY</div>
              <h1 className="section-heading">Funding templates founders actually reuse</h1>
              <p className="section-sub">
                Each template is designed to help you move a real funding workflow forward. No
                filler PDFs. No generic worksheets. Just the parts founders usually end up building
                from scratch in the middle of an application sprint.
              </p>
            </div>

            <div className="template-store-sections">
              {sections.map(([section, templates]) => (
                <section key={section} className="template-store-section reveal visible">
                  <div className="template-store-section-head">
                    <div>
                      <div className="section-eyebrow">{section}</div>
                      <h2 className="template-store-section-title">{section}</h2>
                    </div>
                    <div className="template-store-section-count">
                      {templates.length} template{templates.length === 1 ? '' : 's'}
                    </div>
                  </div>

                  <div className="template-store-grid">
                    {templates.map((template) => (
                      <article
                        key={template.slug}
                        className={`template-store-card${
                          featuredTemplate?.slug === template.slug ? ' template-store-card-featured' : ''
                        }`}
                      >
                        <div className="template-store-card-top">
                          <span className={`template-store-tier template-store-tier-${template.tier}`}>
                            {template.tier === 'pro' ? 'Funded' : 'Included'}
                          </span>
                          <span className="template-store-price">${template.price.toFixed(2)}</span>
                        </div>
                        <h3 className="template-store-card-title">{template.name}</h3>
                        <p className="template-store-card-desc">{template.desc}</p>
                        <ul className="template-store-feature-list">
                          {template.features.slice(0, 4).map((feature) => (
                            <li key={feature}>{feature}</li>
                          ))}
                        </ul>
                        <div className="template-store-card-actions">
                          <a
                            href={buildTemplateUrl(template.slug)}
                            className="btn-primary"
                          >
                            Open template
                          </a>
                          <a
                            href={PLAYBOOK_URL}
                            className="btn-secondary"
                          >
                            View store
                          </a>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
