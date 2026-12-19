/* KEYNEX — site behaviour (plain JavaScript, no build step, no Node.js).
 *
 * Every page is a normal HTML file. This script adds the extras on top:
 *   - first-visit loading screen and the curtain page transition
 *   - smooth wheel scrolling (Lenis, loaded from assets/vendor)
 *   - scroll reveals, header behaviour and the mobile menu
 *   - the cursor ball (mouse only)
 *   - portfolio filters, package tabs and the quotation form
 *
 * Everything still works without it: links are plain links and the content is
 * in the HTML.
 */
;(function () {
  'use strict'

  var root = document.documentElement
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  var wait = function (ms) {
    return new Promise(function (r) {
      setTimeout(r, ms)
    })
  }

  // Page names shown on the transition curtain, keyed by file name.
  // Add an entry here when you add a page.
  var LABELS = {
    index: 'Home',
    services: 'Services',
    'services/website-development': 'Website Design & Development',
    'services/custom-web-applications': 'Custom Web Applications',
    'services/dashboards-admin-portals': 'Dashboards & Admin Portals',
    'services/maintenance-support': 'Website Maintenance & Support',
    portfolio: 'Portfolio',
    'portfolio/che-salon': 'Che Salon Website & Online Booking',
    'portfolio/restaurant-ordering': 'Restaurant Website & Online Ordering',
    'portfolio/clinic-booking-platform': 'Clinic Appointment Platform',
    'portfolio/fitness-studio-portal': 'Fitness Studio Admin Portal',
    'portfolio/logistics-dashboard': 'Logistics Operations Dashboard',
    'portfolio/professional-services-site': 'Professional Services Website',
    packages: 'Packages',
    about: 'About Us',
    contact: 'Contact Us',
    privacy: 'Privacy Policy',
    404: 'Not found',
  }

  // Works for file:// paths, "/about.html" and clean URLs like "/about" alike.
  function cleanPath(pathname) {
    var p = pathname
    try {
      p = decodeURIComponent(pathname)
    } catch (e) {}
    return p.replace(/\/+$/, '').replace(/\.html?$/i, '')
  }
  function pageKey(pathname) {
    var seg = cleanPath(pathname).split('/').filter(Boolean)
    var last = seg[seg.length - 1] || 'index'
    var parent = seg[seg.length - 2]
    if ((parent === 'services' || parent === 'portfolio') && LABELS[parent + '/' + last]) return parent + '/' + last
    return LABELS[last] ? last : ''
  }
  var samePage = function (a, b) {
    return cleanPath(a).replace(/\/index$/i, '') === cleanPath(b).replace(/\/index$/i, '')
  }

  // Lets other scripts (the 3D logo) wait until the page is uncovered.
  var readyCallbacks = []
  var KX = (window.KX = {
    ready: false,
    onReady: function (cb) {
      if (KX.ready) cb()
      else readyCallbacks.push(cb)
    },
  })
  function setReady() {
    if (KX.ready) return
    KX.ready = true
    readyCallbacks.splice(0).forEach(function (cb) {
      cb()
    })
  }

  // ───────────────────────── Smooth scroll ─────────────────────────
  // Lenis smooths the mouse wheel; touch devices keep native scrolling and
  // reduced-motion visitors get no smoothing at all.
  var lenis = null
  function startSmoothScroll() {
    if (reduced || typeof window.Lenis !== 'function') return
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 })
    var loop = function (time) {
      lenis.raf(time)
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  }
  function scrollToTop() {
    if (lenis) lenis.scrollTo(0, { force: true, lock: true })
    else window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }
  function lockScroll(locked) {
    if (!lenis) return
    if (locked) lenis.stop()
    else lenis.start()
  }

  // ───────────────────────── Loading screen ─────────────────────────
  // Shown once per browser session (markup and styles are inline in each page
  // so it paints before any script runs); later pages skip it.
  function finishPreload() {
    var el = document.getElementById('pre-load')
    var shown = el && !root.classList.contains('no-preload')
    try {
      sessionStorage.setItem('keynex-visited', '1')
    } catch (e) {}
    if (!shown) {
      if (el) el.remove()
      return Promise.resolve()
    }
    var loaded = new Promise(function (r) {
      if (document.readyState === 'complete') r()
      else window.addEventListener('load', r, { once: true })
    })
    var minTime = wait(Math.max(0, 1800 - performance.now())) // about one ripple cycle
    var cap = wait(4500) // never hold the visitor longer than this
    return Promise.race([Promise.all([loaded, minTime]), cap]).then(function () {
      return new Promise(function (resolve) {
        el.classList.add('is-done')
        setTimeout(function () {
          el.remove()
          resolve()
        }, 600)
      })
    })
  }

  // ───────────────────────── Curtain ─────────────────────────
  // Two stacked panels (mint, then forest) sweep up over the page before the
  // next page opens; the next page starts covered and lifts them away.
  var curtain = document.getElementById('curtain')
  var curtainMain = curtain && curtain.querySelector('.curtain-main')
  var curtainLabel = curtain && curtain.querySelector('.curtain-label')
  var setPhase = function (phase) {
    if (curtain) curtain.className = 'curtain is-' + phase
  }
  function afterTransition(el, ms) {
    return new Promise(function (resolve) {
      var done = false
      var finish = function () {
        if (done) return
        done = true
        if (el) el.removeEventListener('transitionend', onEnd)
        resolve()
      }
      var onEnd = function (e) {
        if (e.target === el && e.propertyName === 'transform') finish()
      }
      if (el) el.addEventListener('transitionend', onEnd)
      setTimeout(finish, ms + 120) // a missed transitionend can never stall navigation
    })
  }
  function cover(label) {
    if (!curtain) return Promise.resolve()
    curtainLabel.textContent = label
    setPhase('covering')
    return afterTransition(curtainMain, 650).then(function () {
      setPhase('covered')
    })
  }
  function reveal() {
    if (!curtain || curtain.classList.contains('is-idle')) return Promise.resolve()
    setPhase('revealing')
    return afterTransition(curtainMain, 750).then(function () {
      setPhase('idle')
    })
  }

  // ───────────────────────── Navigation ─────────────────────────
  var leaving = false
  var pendingHref = ''

  function go(url) {
    // Same page: back to the top, or (new query, e.g. another package preset) no transition.
    if (samePage(url.pathname, location.pathname)) {
      closeMenu()
      if (url.search === location.search) {
        scrollToTop()
        return
      }
      history.pushState(null, '', url.href)
      window.dispatchEvent(new Event('kx:query'))
      return
    }
    if (reduced || !curtain) {
      location.href = url.href
      return
    }
    pendingHref = url.href
    if (leaving) return // already covering: just go to the newest target
    leaving = true
    cover(LABELS[pageKey(url.pathname)] || '').then(function () {
      location.href = pendingHref
    })
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    var a = e.target.closest && e.target.closest('a[href]')
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
    var raw = a.getAttribute('href')
    if (!raw || raw.charAt(0) === '#' || /^(mailto|tel|sms|javascript):/i.test(raw)) return
    var url = new URL(a.href, location.href)
    if (url.protocol !== location.protocol || url.host !== location.host) return
    if (url.hash && samePage(url.pathname, location.pathname)) return
    e.preventDefault()
    go(url)
  })

  window.addEventListener('popstate', function () {
    window.dispatchEvent(new Event('kx:query'))
  })

  // Back/forward can restore this page from the browser cache with the curtain
  // still down: lift it again.
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return
    leaving = false
    closeMenu()
    reveal()
  })

  // ───────────────────────── Scroll reveals ─────────────────────────
  // [data-reveal] elements fade and rise in the first time they enter the
  // viewport; a number staggers them (data-reveal="2" waits 2 × 90ms).
  function startReveals() {
    if (!root.classList.contains('reveal-ready')) return
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return
          var el = entry.target
          var step = Number(el.getAttribute('data-reveal')) || 0
          el.style.transitionDelay = step * 90 + 'ms'
          el.classList.add('is-revealed')
          // Clear the delay afterwards so hover transitions stay instant.
          setTimeout(function () {
            el.style.transitionDelay = ''
          }, 1200 + step * 90)
          io.unobserve(el)
        })
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.04 },
    )
    document.querySelectorAll('[data-reveal]:not(.is-revealed)').forEach(function (el) {
      io.observe(el)
    })
  }

  // ───────────────────────── Header & mobile menu ─────────────────────────
  var header = document.getElementById('site-header')
  var menu = document.getElementById('mobile-menu')
  var menuButton = header && header.querySelector('.menu-button')
  var menuOpen = false
  var tucked = false

  function syncHeader() {
    if (header) header.classList.toggle('is-hidden', tucked && !menuOpen)
  }
  function setMenu(open) {
    if (!menu || !menuButton || open === menuOpen) return
    menuOpen = open
    menuButton.classList.toggle('is-open', open)
    menuButton.setAttribute('aria-expanded', String(open))
    menuButton.firstElementChild.textContent = open ? 'Close' : 'Menu'
    menu.classList.toggle('is-open', open)
    // The closed menu stays in the page (so it can animate) but can't be focused or clicked.
    if (open) menu.removeAttribute('inert')
    else menu.setAttribute('inert', '')
    root.classList.toggle('menu-open', open)
    lockScroll(open)
    syncHeader()
  }
  function closeMenu() {
    setMenu(false)
  }

  if (header) {
    // Pills turn solid after the top of the page; the bar tucks away while
    // scrolling down and returns on the way up.
    var lastY = window.scrollY
    var onScroll = function () {
      var y = window.scrollY
      header.classList.toggle('is-scrolled', y > 24)
      if (Math.abs(y - lastY) > 6) {
        tucked = y > lastY && y > 240
        lastY = y
      }
      syncHeader()
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
  }
  if (menuButton) {
    menuButton.addEventListener('click', function () {
      setMenu(!menuOpen)
    })
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu()
    })
    var desktop = window.matchMedia('(min-width: 1024px)')
    var onDesktop = function () {
      if (desktop.matches) closeMenu()
    }
    if (desktop.addEventListener) desktop.addEventListener('change', onDesktop)
  }

  // ───────────────────────── Cursor ─────────────────────────
  // A small dot on the pointer and a larger ball gliding after it. The ball
  // grows over links and buttons, and shows the KEYNEX mark over [data-cursor]
  // areas (project and service previews).
  function startCursor() {
    if (reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    var INTERACTIVE = 'a, button, summary, select, label, [role="button"], .chip'
    var TEXT = 'input, textarea, [contenteditable="true"]'
    var LIGHT = '.on-light'

    var ball = document.createElement('div')
    ball.className = 'cursor-ball'
    ball.setAttribute('aria-hidden', 'true')
    ball.innerHTML =
      '<span class="cursor-ball-inner"><span class="cursor-ball-label"><svg viewBox="0 0 640 320" aria-hidden="true">' +
      '<path fill="currentColor" d="M0 0 L253 165 L253 115 L300 47 L300 157 L320 179 L340 157 L340 47 L387 115 L387 165 L640 0 L510 175 L477 175 L360 320 L280 320 L163 175 L130 175 Z"/>' +
      '</svg></span></span>'
    var dot = document.createElement('div')
    dot.className = 'cursor-dot'
    dot.setAttribute('aria-hidden', 'true')
    document.body.appendChild(ball)
    document.body.appendChild(dot)
    root.classList.add('has-cursor')

    var target = { x: -100, y: -100 }
    var pos = { x: -100, y: -100 }
    var running = false
    var last = 0
    var tick = function (now) {
      // Frame-rate independent easing toward the pointer (same feel at 60 Hz or 144 Hz).
      var dt = last ? Math.min(64, now - last) : 16.7
      last = now
      var k = 1 - Math.pow(1 - 0.2, dt / 16.7)
      pos.x += (target.x - pos.x) * k
      pos.y += (target.y - pos.y) * k
      ball.style.transform = 'translate3d(' + pos.x + 'px, ' + pos.y + 'px, 0)'
      if (Math.abs(target.x - pos.x) < 0.1 && Math.abs(target.y - pos.y) < 0.1) {
        running = false
        last = 0
        return
      }
      requestAnimationFrame(tick)
    }
    var wake = function () {
      if (running) return
      running = true
      requestAnimationFrame(tick)
    }

    window.addEventListener(
      'pointermove',
      function (e) {
        if (e.pointerType !== 'mouse') return
        target.x = e.clientX
        target.y = e.clientY
        dot.style.transform = 'translate3d(' + e.clientX + 'px, ' + e.clientY + 'px, 0)'
        root.classList.add('cursor-visible')
        wake()
      },
      { passive: true },
    )
    document.addEventListener(
      'pointerover',
      function (e) {
        var el = e.target
        if (!el || !el.closest) return
        var labelled = el.closest('[data-cursor]')
        root.classList.toggle('cursor-text', !!el.closest(TEXT))
        root.classList.toggle('cursor-link', !labelled && !!el.closest(INTERACTIVE))
        root.classList.toggle('cursor-label', !!labelled)
        root.classList.toggle('cursor-light', !!el.closest(LIGHT))
      },
      { passive: true },
    )
    window.addEventListener(
      'pointerdown',
      function () {
        root.classList.add('cursor-down')
      },
      { passive: true },
    )
    window.addEventListener(
      'pointerup',
      function () {
        root.classList.remove('cursor-down')
      },
      { passive: true },
    )
    root.addEventListener('pointerleave', function () {
      root.classList.remove('cursor-visible')
    })
  }

  // Restarts a CSS animation (used for the fade when filtered content swaps).
  function replay(el, cls) {
    el.classList.remove(cls)
    void el.offsetWidth
    el.classList.add(cls)
  }

  // ───────────────────────── Portfolio filters ─────────────────────────
  function startPortfolioFilters() {
    var filters = document.getElementById('project-filters')
    var grid = document.getElementById('project-grid')
    if (!filters || !grid) return
    var count = document.getElementById('project-count')
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.project-card'))
    filters.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-filter]')
      if (!btn) return
      var filter = btn.getAttribute('data-filter')
      filters.querySelectorAll('[data-filter]').forEach(function (b) {
        var on = b === btn
        b.classList.toggle('is-active', on)
        b.setAttribute('aria-pressed', String(on))
      })
      var shown = 0
      cards.forEach(function (card) {
        var show = filter === 'all' || card.getAttribute('data-services').split(' ').indexOf(filter) !== -1
        card.hidden = !show
        if (show) shown++
      })
      if (count) count.textContent = shown + ' projects shown'
      replay(grid, 'fade-swap')
    })
  }

  // ───────────────────────── Package tabs ─────────────────────────
  // packages.html?service=<slug> opens that service's tab.
  function startPackageTabs() {
    var tabs = document.getElementById('package-tabs')
    if (!tabs) return
    var groups = Array.prototype.slice.call(document.querySelectorAll('[data-package-group]'))
    var select = function (service, animate) {
      var target =
        groups.filter(function (g) {
          return g.getAttribute('data-package-group') === service
        })[0] || groups[0]
      var id = target.getAttribute('data-package-group')
      tabs.querySelectorAll('[data-service]').forEach(function (b) {
        var on = b.getAttribute('data-service') === id
        b.classList.toggle('is-active', on)
        b.setAttribute('aria-pressed', String(on))
      })
      groups.forEach(function (g) {
        g.hidden = g !== target
      })
      if (animate) replay(target, 'fade-swap')
    }
    tabs.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-service]')
      if (btn) select(btn.getAttribute('data-service'), true)
    })
    var fromQuery = function () {
      select(new URLSearchParams(location.search).get('service'), false)
    }
    fromQuery()
    window.addEventListener('kx:query', fromQuery)
  }

  // ───────────────────────── Quotation form ─────────────────────────
  var ICON = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    external: '<path d="M7 17 17 7M8 7h9v9"/>',
  }
  var svgIcon = function (paths, size, cls) {
    return (
      '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.75" ' +
      'stroke-linecap="round" stroke-linejoin="round" class="icon' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false">' + paths + '</svg>'
    )
  }
  var escapeHtml = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }
  var buttonHtml = function (href, text, variant, external) {
    return (
      '<a href="' + escapeHtml(href) + '" class="btn btn-' + variant + ' btn-md"' + (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
      '<span class="btn-glass"><span class="btn-text">' + escapeHtml(text) + '</span>' + svgIcon(external ? ICON.external : ICON.arrow, 16, 'btn-arrow') + '</span></a>'
    )
  }

  function startContactForm() {
    var form = document.getElementById('contact-form')
    var dataEl = document.getElementById('kx-form-data')
    if (!form || !dataEl) return
    var data = JSON.parse(dataEl.textContent)
    var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
    var PHONE = /^[+()\d\s.-]{6,24}$/
    var FIELDS = ['name', 'email', 'phone', 'service', 'message']
    var $ = function (name) {
      return form.elements[name]
    }
    var summary = document.getElementById('cf-package')
    var legend = document.getElementById('cf-details-legend')
    var messageLabel = form.querySelector('label[for="cf-message"]')
    var errorBox = form.querySelector('.form-error')
    var submit = form.querySelector('button[type="submit"]')
    var submitText = submit.querySelector('.btn-text')
    var pkg = '' // package chosen with "Get Started" on the Packages page (not shown as a field)
    var submitted = false

    var serviceInfo = function (value) {
      return (
        data.services.filter(function (o) {
          return o.value === value
        })[0] || null
      )
    }
    var currentTier = function () {
      return (
        (data.packages[$('service').value] || []).filter(function (t) {
          return t.id === pkg
        })[0] || null
      )
    }

    function render() {
      var tier = currentTier()
      summary.hidden = !tier
      if (tier) {
        summary.querySelector('p').innerHTML =
          '<strong>' + escapeHtml(tier.name) + '</strong> · ' + escapeHtml(tier.price) + (tier.per ? ' ' + escapeHtml(tier.per) : '') + '. ' +
          escapeHtml(tier.summary) + ' <a href="packages.html?service=' + encodeURIComponent($('service').value) + '">Compare packages</a>'
      }
      // Maintenance is a monthly plan, so the copy talks about an existing website.
      var info = serviceInfo($('service').value)
      var monthly = !!info && info.billing === 'monthly'
      legend.lastChild.nodeValue = monthly ? ' Website details' : ' Project details'
      messageLabel.firstChild.nodeValue = monthly ? 'About your website' : 'Project description'
      $('message').placeholder = monthly
        ? 'Your website address, the platform it runs on and anything you need help with.'
        : 'Tell us about your business, what you need and any must-have features.'
    }

    // Reads ?service=…&package=… (set by the "Get Started" buttons on the Packages page).
    function applyPreset() {
      var q = new URLSearchParams(location.search)
      var service = serviceInfo(q.get('service')) ? q.get('service') : ''
      if (!service) return render()
      var tiers = data.packages[service] || []
      var wanted = q.get('package')
      $('service').value = service
      pkg = tiers.some(function (t) {
        return t.id === wanted
      })
        ? wanted
        : ''
      if (submitted) showErrors(validate())
      render()
    }

    function validate() {
      var e = {}
      if ($('name').value.trim().length < 2) e.name = 'Please enter your full name.'
      if (!EMAIL.test($('email').value.trim())) e.email = 'Please enter a valid email address.'
      if (!PHONE.test($('phone').value.trim())) e.phone = 'Please enter a valid phone number.'
      if (!$('service').value) e.service = 'Please choose the service you need.'
      if ($('message').value.trim().length < 20) e.message = 'Please tell us a little more (at least 20 characters).'
      return e
    }

    function showErrors(errors) {
      FIELDS.forEach(function (k) {
        var input = $(k)
        var field = input.closest('.field')
        var id = input.id + '-error'
        var msg = document.getElementById(id)
        if (errors[k]) {
          field.classList.add('has-error')
          input.setAttribute('aria-invalid', 'true')
          input.setAttribute('aria-describedby', id)
          if (!msg) {
            msg = document.createElement('p')
            msg.id = id
            msg.className = 'field-error'
            field.appendChild(msg)
          }
          msg.textContent = errors[k]
        } else {
          field.classList.remove('has-error')
          input.removeAttribute('aria-invalid')
          input.removeAttribute('aria-describedby')
          if (msg) msg.remove()
        }
      })
    }

    function setSending(on) {
      submit.disabled = on
      if (on) submit.setAttribute('aria-busy', 'true')
      else submit.removeAttribute('aria-busy')
      submitText.textContent = on ? 'Sending…' : 'Request Quotation'
    }

    function collect() {
      var tier = currentTier()
      var info = serviceInfo($('service').value)
      return {
        name: $('name').value.trim(),
        company: $('company').value.trim(),
        email: $('email').value.trim(),
        phone: $('phone').value.trim(),
        service: $('service').value,
        serviceName: info ? info.label : '',
        package: tier ? pkg : '',
        // Human-readable package (with its price) so the enquiry is clear on its own.
        packageName: tier ? tier.name + ': ' + tier.price + (tier.per ? ' ' + tier.per : '') : '',
        message: $('message').value.trim(),
      }
    }

    function emailText(entry) {
      var lines = ['Name: ' + entry.name]
      if (entry.company) lines.push('Company: ' + entry.company)
      lines.push('Email: ' + entry.email, 'Phone: ' + entry.phone, 'Service: ' + entry.serviceName)
      if (entry.packageName) lines.push('Package: ' + entry.packageName)
      lines.push('', entry.message)
      return lines.join('\n')
    }

    // No form endpoint set: open the visitor's email app with the request filled in.
    function openEmailApp(entry) {
      var subject = 'Quotation request: ' + entry.serviceName + (entry.packageName ? ' (' + entry.packageName + ')' : '')
      window.location.href =
        'mailto:' + form.getAttribute('data-email') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(emailText(entry))
    }

    function showDone(mode, entry) {
      var tier = currentTier()
      var first = escapeHtml(entry.name.split(' ')[0])
      var topic = tier ? 'the <strong>' + escapeHtml(tier.name) + '</strong> package' : 'your custom build'
      var done = document.createElement('div')
      done.className = 'form-done'
      done.tabIndex = -1
      done.setAttribute('role', 'status')
      var html = '<span class="form-done-icon">' + svgIcon(ICON.check, 28) + '</span>'
      if (mode === 'email') {
        var wa = 'https://wa.me/' + form.getAttribute('data-whatsapp') + '?text=' + encodeURIComponent('Hello KEYNEX, I would like a quotation.\n\n' + emailText(entry))
        html +=
          '<h2 class="h3">Almost done, ' + first + '!</h2>' +
          '<p>Your email app should now be open with your request to discuss ' + topic + ', addressed to <strong>' +
          escapeHtml(form.getAttribute('data-email')) + '</strong>. Press send there and we’ll get back to you at <strong>' + escapeHtml(entry.email) +
          '</strong>.</p><p>Email app didn’t open? Send the same details on WhatsApp instead.</p>' +
          '<div class="hero-actions">' + buttonHtml(wa, 'Send on WhatsApp', 'primary', true) + buttonHtml('portfolio.html', 'Browse our portfolio', 'secondary') + '</div>'
      } else {
        html +=
          '<h2 class="h3">Thank you, ' + first + '!</h2>' +
          '<p>Your quotation request has been received. Our team will get in touch with you shortly at <strong>' + escapeHtml(entry.email) +
          '</strong> to discuss ' + topic + '.</p>' + buttonHtml('portfolio.html', 'Browse our portfolio', 'secondary')
      }
      done.innerHTML = html
      form.replaceWith(done)
      done.focus()
    }

    form.addEventListener('input', function () {
      if (submitted) showErrors(validate())
    })
    // Changing the service clears a package that belonged to the previous one.
    $('service').addEventListener('change', function () {
      pkg = ''
      if (submitted) showErrors(validate())
      render()
    })

    form.addEventListener('submit', function (e) {
      e.preventDefault()
      submitted = true
      var errors = validate()
      showErrors(errors)
      var first = FIELDS.filter(function (k) {
        return errors[k]
      })[0]
      if (first) {
        $(first).focus()
        return
      }
      var entry = collect()
      errorBox.textContent = ''

      // Honeypot filled in: pretend success so bots learn nothing.
      if ($('website').value.trim()) return showDone('sent', entry)

      var endpoint = (form.getAttribute('data-endpoint') || '').trim()
      if (!endpoint) {
        openEmailApp(entry)
        return showDone('email', entry)
      }

      // Hidden inputs added to the form (e.g. a form service's access key) are sent too.
      // _subject, _replyto and _template are understood by FormSubmit (and _subject/_replyto by
      // Formspree): a clear subject line, "Reply" goes straight to the customer, and a tidy table layout.
      var body = {
        _subject: 'Quotation request from ' + entry.name + (entry.serviceName ? ': ' + entry.serviceName : ''),
        _replyto: entry.email,
        _template: 'table',
      }
      form.querySelectorAll('input[type="hidden"][name]').forEach(function (input) {
        body[input.name] = input.value
      })
      Object.keys(entry).forEach(function (k) {
        body[k] = entry[k]
      })

      setSending(true)
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      })
        .then(function (res) {
          return res
            .json()
            .catch(function () {
              return {}
            })
            .then(function (json) {
              // FormSubmit answers { success: "true" | "false" } as text; Formspree { ok }.
              if (!res.ok || json.ok === false || String(json.success) === 'false') {
                var msg = json.error || (json.errors && json.errors[0] && json.errors[0].message) || json.message
                throw new Error(msg || 'Something went wrong. Please try again.')
              }
              showDone('sent', entry)
            })
        })
        .catch(function (err) {
          setSending(false)
          var reason =
            !err || err.name === 'TypeError' || !err.message ? 'We could not reach the server. Please check your connection and try again.' : err.message
          // Never lose an enquiry: point to the direct email address as well.
          var to = escapeHtml(form.getAttribute('data-email'))
          errorBox.innerHTML = escapeHtml(reason) + ' You can also email us at <a href="mailto:' + to + '">' + to + '</a>.'
        })
    })

    applyPreset()
    window.addEventListener('kx:query', applyPreset)
  }

  // ───────────────────────── Start ─────────────────────────
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear()
  })
  startSmoothScroll()
  startCursor()
  startPortfolioFilters()
  startPackageTabs()
  startContactForm()
  KX.onReady(startReveals)

  // Hold the curtain briefly (until fonts are in and the first-visit loading
  // screen has played), then lift it.
  if (reduced) {
    finishPreload()
    setReady()
  } else {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()
    Promise.race([fonts, wait(900)])
      .then(function () {
        return wait(250)
      })
      .then(finishPreload)
      .then(function () {
        setReady()
        return reveal()
      })
  }
})()
