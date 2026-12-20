import Image from 'next/image';

const workflow = [
  {
    title: 'Document the issue',
    description:
      'Capture photographs, the location and site notes. Review the suggested category and severity before creating your report.',
  },
  {
    title: 'Build a shared record',
    description:
      'Find nearby reports, add supporting evidence and follow the history of a case with your community.',
  },
  {
    title: 'Raise a complaint',
    description:
      'Prepare a complaint in English or Hindi, export a PDF and record the reference from the relevant authority.',
  },
  {
    title: 'Verify the resolution',
    description:
      'Compare before-and-after photographs and let an independent citizen confirm or dispute the repair.',
  },
];

const endpointGroups = [
  {
    title: 'Discover & follow',
    endpoints: [
      ['GET', '/api/home', 'Community dashboard and recent activity'],
      ['GET', '/api/issues', 'Search and filter reported issues'],
      ['GET', '/api/issues/:id', 'Case details, evidence and history'],
      ['GET', '/api/notifications', 'Citizen notifications'],
      ['POST', '/api/issues/:id/subscribe', 'Manage case subscriptions'],
    ],
  },
  {
    title: 'Reporting & evidence',
    endpoints: [
      ['POST', '/api/issues/draft', 'Prepare an editable report from site notes'],
      [
        'POST',
        '/api/issues/find-duplicates',
        'Identify nearby matching reports',
      ],
      ['POST', '/api/issues', 'Create a report'],
      ['POST', '/api/issues/:id/evidence', 'Contribute photographs'],
      ['POST', '/api/issues/:id/confirm', 'Confirm an issue is present'],
      ['POST', '/api/issues/:id/flag', 'Flag inappropriate content'],
    ],
  },
  {
    title: 'Complaints & resolution',
    endpoints: [
      ['POST', '/api/issues/:id/complaints', 'Prepare a complaint draft'],
      ['POST', '/api/issues/:id/escalate', 'Prepare an escalation draft'],
      [
        'POST',
        '/api/issues/:id/complaints/:complaintId/submit',
        'Record an official reference',
      ],
      [
        'POST',
        '/api/issues/:id/verify-resolution',
        'Propose a repair for independent review',
      ],
      [
        'POST',
        '/api/issues/:id/resolution-vote',
        'Verify, dispute or reopen a case',
      ],
    ],
  },
  {
    title: 'Notification delivery',
    endpoints: [
      ['POST', '/api/devices/register', 'Register a push notification token'],
      [
        'POST',
        '/api/jobs/notifications',
        'Deliver queued notifications using the scheduler secret',
      ],
    ],
  },
];

function Brand() {
  return (
    <a className="brand" href="#top" aria-label="CivicTrace home">
      <span className="brand-mark" aria-hidden="true">
        <span />
      </span>
      Civic<span>Trace</span>
    </a>
  );
}

export default function Home() {
  return (
    <div id="top">
      <header className="site-header">
        <div className="shell header-inner">
          <Brand />
          <nav aria-label="Main navigation">
            <a href="#workflow">How it works</a>
            <a className="nav-cta" href="#api">
              API reference <span aria-hidden="true">↗</span>
            </a>
          </nav>
        </div>
      </header>
      <main>
        <section className="shell hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="indicator" /> A platform for civic action
            </p>
            <h1 id="hero-title">
              Every issue deserves <em>a resolution.</em>
            </h1>
            <p className="hero-description">
              Turn street-level problems into a documented, actionable record
              that your community can follow from the first photograph to the
              final repair.
            </p>
            <div className="hero-actions">
              <a href="/" className="button primary">
                Open CivicTrace <span aria-hidden="true">↗</span>
              </a>
              <a href="#api" className="button secondary">
                Developer API <span aria-hidden="true">↓</span>
              </a>
            </div>
            <div className="hero-note">
              <span className="small-mark" aria-hidden="true">
                ✓
              </span>
              <span>
                Photo evidence. Community participation. Independent
                verification.
              </span>
            </div>
          </div>
          <figure className="hero-visual">
            <div className="hero-photo">
              <Image
                src="/images/civic-reporting.webp"
                alt="A citizen photographing a damaged pavement in an Indian neighbourhood"
                fill
                sizes="(max-width: 760px) 100vw, 52vw"
                priority
              />
              <div className="photo-caption">
                <span className="caption-marker" aria-hidden="true">
                  <span />
                </span>
                <div>
                  <strong>Start with evidence</strong>
                  <span>Photograph the site. Document the problem.</span>
                </div>
              </div>
            </div>
            <figcaption>Illustrative photograph · AI-generated</figcaption>
          </figure>
        </section>
        <section
          className="workflow-section"
          id="workflow"
          aria-labelledby="workflow-title"
        >
          <div className="shell">
            <div className="section-heading">
              <div>
                <p className="eyebrow">The citizen journey</p>
                <h2 id="workflow-title">From a report to a repair.</h2>
              </div>
              <p>
                One case brings together the evidence, people and official
                references needed to track a local problem.
              </p>
            </div>
            <ol className="workflow-grid">
              {workflow.map((step, index) => (
                <li key={step.title} className="workflow-step">
                  <span className="step-number">0{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section
          className="api-section shell"
          id="api"
          aria-labelledby="api-title"
        >
          <div className="api-intro">
            <p className="eyebrow">For developers</p>
            <h2 id="api-title">The CivicTrace API.</h2>
            <p>
              The backend connects the mobile app to authenticated case records,
              private evidence and citizen repair reviews.
            </p>
            <div className="request-example">
              <div className="request-header">
                <span>Example request</span>
                <span className="request-method">GET</span>
              </div>
              <pre>
                <code>
                  {
                    'curl http://localhost:3001/api/issues \\\n  -H "Authorization: Bearer <token>"'
                  }
                </code>
              </pre>
              <p>Use your backend origin and a Supabase access token.</p>
            </div>
            <p className="privacy-note">
              Citizen endpoints require authentication. The notification worker
              uses a separate scheduler secret.
            </p>
          </div>
          <div className="endpoint-list">
            {endpointGroups.map((group, index) => (
              <details
                key={group.title}
                className="endpoint-group"
                open={index === 0 || undefined}
              >
                <summary>
                  <span>{group.title}</span>
                  <span className="endpoint-count">
                    {group.endpoints.length} endpoints
                  </span>
                  <span className="chevron" aria-hidden="true" />
                </summary>
                <div className="endpoint-rows">
                  {group.endpoints.map(([method, path, description]) => (
                    <div className="endpoint" key={`${method} ${path}`}>
                      <span className={`method ${method.toLowerCase()}`}>
                        {method}
                      </span>
                      <div>
                        <code>{path}</code>
                        <p>{description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="shell footer-inner">
          <Brand />
          <span>Building a shared record for better neighbourhoods.</span>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
