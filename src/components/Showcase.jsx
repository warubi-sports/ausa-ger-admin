import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

// Animated counter hook
function useCounter(end, duration = 2000, startOnView = true) {
  const [count, setCount] = useState(0)
  const [hasStarted, setHasStarted] = useState(!startOnView)
  const ref = useRef(null)

  useEffect(() => {
    if (!startOnView) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setHasStarted(true) },
      { threshold: 0.3 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [startOnView])

  useEffect(() => {
    if (!hasStarted) return
    let startTime = null
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / duration, 1)
      setCount(Math.floor(progress * end))
      if (progress < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [hasStarted, end, duration])

  return { count, ref }
}

// Scroll reveal hook
function useScrollReveal() {
  const ref = useRef(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true) },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return { ref, isVisible }
}

// Feature Card Component
function FeatureCard({ title, description, icon, gifSrc, gifId, delay = 0, reverse = false }) {
  const { ref, isVisible } = useScrollReveal()

  return (
    <div
      ref={ref}
      className={`showcase-feature ${reverse ? 'reverse' : ''} ${isVisible ? 'visible' : ''}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <div className="showcase-feature-content">
        <div className="showcase-feature-icon">{icon}</div>
        <h3 className="showcase-feature-title">{title}</h3>
        <p className="showcase-feature-desc">{description}</p>
      </div>
      <div className="showcase-feature-demo" id={gifId}>
        {gifSrc ? (
          <img src={gifSrc} alt={title} className="showcase-demo-gif" loading="lazy" />
        ) : (
          <div className="showcase-demo-placeholder">
            <div className="showcase-demo-icon">{icon}</div>
            <span className="showcase-demo-label">Coming Soon</span>
          </div>
        )}
      </div>
    </div>
  )
}

export function Showcase() {
  const athletes = useCounter(1100, 2500)
  const dataPoints = useCounter(105, 2000)
  const cycles = useCounter(4, 1500)
  const syncMinutes = useCounter(15, 1000)

  const features = [
    {
      title: 'Massive Data Grid',
      description: 'Virtual scrolling through 1,100+ athletes with 105 customizable columns. Inline editing, sorting, filtering—all blazing fast.',
      icon: '📊',
      gifId: 'demo-grid',
      gifSrc: '/showcase/demo-grid.gif'
    },
    {
      title: 'AI-Powered Smart Search',
      description: 'Type natural language like "D1 soccer from Germany" and watch it parse into smart filters automatically.',
      icon: '🔍',
      gifId: 'demo-search',
      gifSrc: '/showcase/demo-search.gif'
    },
    {
      title: 'RosterAI Assistant',
      description: 'Ask questions about your entire roster. Get insights on athlete distribution, data gaps, and top performers instantly.',
      icon: '🤖',
      gifId: 'demo-ai',
      gifSrc: '/showcase/demo-ai.gif'
    },
    {
      title: 'Complete Athlete Profiles',
      description: 'Every data point you need: academics, athletics, career history, media links. Plus AI-generated evaluations and recruitment strategies.',
      icon: '👤',
      gifId: 'demo-profile',
      gifSrc: '/showcase/demo-profile.png'
    },
    {
      title: 'Stats Scraping',
      description: 'Auto-aggregate 4+ seasons of player stats from FuPa and Transfermarkt. One click to refresh the entire roster.',
      icon: '⚡',
      gifId: 'demo-scrape',
      gifSrc: '/showcase/demo-stats.png'
    },
    {
      title: 'Google Sheets Sync',
      description: 'Bidirectional sync every 15 minutes. Your team can work in spreadsheets while everything stays in sync.',
      icon: '🔄',
      gifId: 'demo-sync',
      gifSrc: '/showcase/demo-sync.png'
    },
    {
      title: 'Version Control',
      description: 'Full audit trail of every change. Restore any athlete profile to any previous state with one click.',
      icon: '⏱️',
      gifId: 'demo-version',
      gifSrc: '/showcase/demo-version.png'
    },
    {
      title: 'Mobile Ready',
      description: 'Full functionality on any device. Manage your roster from the sidelines or the office.',
      icon: '📱',
      gifId: 'demo-mobile',
      gifSrc: '/showcase/demo-mobile.png'
    }
  ]

  return (
    <div className="showcase">
      {/* Animated Background */}
      <div className="showcase-bg">
        <div className="showcase-bg-grid" />
        <div className="showcase-bg-glow" />
        <div className="showcase-bg-lines" />
      </div>

      {/* Hero Section */}
      <header className="showcase-hero">
        <div className="showcase-hero-content">
          <div className="showcase-badge">
            <span className="showcase-badge-dot" />
            Athlete Recruitment Platform
          </div>
          <h1 className="showcase-title">
            <span className="showcase-title-line">Manage</span>
            <span className="showcase-title-accent">1,100+ Athletes</span>
            <span className="showcase-title-line">with AI-Powered Insights</span>
          </h1>
          <p className="showcase-subtitle">
            The command center for college sports recruitment.
            Track every athlete, every data point, every opportunity—all in one place.
          </p>
          <div className="showcase-cta-group">
            <Link to="/" className="showcase-cta-primary">
              <span>Try It Now</span>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </Link>
            <a href="#features" className="showcase-cta-secondary">
              See Features
            </a>
          </div>
        </div>

        {/* Hero Visual */}
        <div className="showcase-hero-visual">
          <div className="showcase-hero-screen">
            <div className="showcase-hero-demo" id="demo-hero">
              <div className="showcase-demo-placeholder hero">
                <div className="showcase-hero-mockup">
                  <div className="showcase-mockup-header">
                    <span className="showcase-mockup-dot red" />
                    <span className="showcase-mockup-dot yellow" />
                    <span className="showcase-mockup-dot green" />
                    <span className="showcase-mockup-title">Athlete Quick View</span>
                  </div>
                  <div className="showcase-mockup-stats">
                    <span>1,104 Athletes</span>
                    <span>•</span>
                    <span>688 Placed</span>
                    <span>•</span>
                    <span>91 Ready</span>
                  </div>
                  <div className="showcase-mockup-grid">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="showcase-mockup-row" style={{ opacity: 1 - i * 0.12 }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Bar */}
      <section className="showcase-stats">
        <div className="showcase-stats-inner">
          <div className="showcase-stat" ref={athletes.ref}>
            <span className="showcase-stat-value">{athletes.count.toLocaleString()}+</span>
            <span className="showcase-stat-label">Athletes Managed</span>
          </div>
          <div className="showcase-stat-divider" />
          <div className="showcase-stat" ref={dataPoints.ref}>
            <span className="showcase-stat-value">{dataPoints.count}+</span>
            <span className="showcase-stat-label">Data Points Each</span>
          </div>
          <div className="showcase-stat-divider" />
          <div className="showcase-stat" ref={cycles.ref}>
            <span className="showcase-stat-value">{cycles.count}</span>
            <span className="showcase-stat-label">Recruiting Cycles</span>
          </div>
          <div className="showcase-stat-divider" />
          <div className="showcase-stat" ref={syncMinutes.ref}>
            <span className="showcase-stat-value">{syncMinutes.count} min</span>
            <span className="showcase-stat-label">Real-time Sync</span>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="showcase-features" id="features">
        <div className="showcase-section-header">
          <h2 className="showcase-section-title">Everything You Need</h2>
          <p className="showcase-section-desc">
            Built for recruitment teams who manage hundreds of athletes across multiple sports and recruiting cycles.
          </p>
        </div>

        <div className="showcase-features-list">
          {features.map((feature, i) => (
            <FeatureCard
              key={feature.title}
              {...feature}
              delay={i * 100}
              reverse={i % 2 === 1}
            />
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="showcase-final-cta">
        <div className="showcase-final-cta-content">
          <h2 className="showcase-final-title">Ready to Transform Your Recruitment?</h2>
          <p className="showcase-final-desc">
            Join Athletes USA in managing the next generation of college athletes.
          </p>
          <Link to="/" className="showcase-cta-primary large">
            <span>Get Started</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="showcase-footer">
        <div className="showcase-footer-content">
          <span>Athletes USA Quick View</span>
          <span className="showcase-footer-divider">•</span>
          <span>Powered by Warubi Sports</span>
        </div>
      </footer>
    </div>
  )
}
