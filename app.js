
// ================================
// FloBloom — Period Cycle Tracker
// Core Application Logic
// ================================

(function () {
    'use strict';

    // ---- State ----
    let cycleData = JSON.parse(localStorage.getItem('floBloomData')) || null;
    let currentCalMonth = new Date().getMonth();
    let currentCalYear = new Date().getFullYear();
    let selectedFlow = 'medium';
    let selectedMood = 'okay';

    // ---- Simulated Historical Data ----
    const simulatedHistory = generateSimulatedHistory();

    function generateSimulatedHistory() {
        const history = [];
        const moods = ['great', 'good', 'okay', 'low', 'terrible'];
        const moodEmojis = { great: '😊', good: '🙂', okay: '😐', low: '😔', terrible: '😢' };
        const flows = ['light', 'medium', 'heavy'];
        const symptomsList = ['Cramps', 'Headache', 'Bloating', 'Fatigue', 'Mood Swings', 'Acne', 'Back Pain', 'Cravings'];
        const today = new Date();

        for (let i = 5; i >= 0; i--) {
            const startDate = new Date(today);
            startDate.setDate(startDate.getDate() - (i * 28 + Math.floor(Math.random() * 5 - 2)));
            const cycleLen = 26 + Math.floor(Math.random() * 6);
            const periodDur = 3 + Math.floor(Math.random() * 4);
            const flow = flows[Math.floor(Math.random() * flows.length)];
            const mood = moods[Math.floor(Math.random() * moods.length)];
            const numSymptoms = 2 + Math.floor(Math.random() * 4);
            const symptoms = [];
            const shuffled = [...symptomsList].sort(() => 0.5 - Math.random());
            for (let s = 0; s < numSymptoms; s++) symptoms.push(shuffled[s]);

            history.push({
                startDate: startDate.toISOString().split('T')[0],
                cycleLength: cycleLen,
                periodDuration: periodDur,
                flow,
                mood,
                moodEmoji: moodEmojis[mood],
                symptoms
            });
        }
        return history;
    }

    // ---- DOM Ready ----
    document.addEventListener('DOMContentLoaded', () => {
        initNav();
        initForm();
        initCalendar();
        initInsightsCharts();
        initTips();
        initHistoryTable();
        initScrollAnimations();
        initHeroStats();
        setDefaultDate();

        if (cycleData) {
            updatePredictions(cycleData);
            renderCalendar();
        } else {
            renderCalendar();
        }
    });

    // ---- Navigation ----
    function initNav() {
        const navbar = document.getElementById('navbar');
        const toggle = document.getElementById('mobileToggle');
        const links = document.querySelector('.nav-links');

        window.addEventListener('scroll', () => {
            navbar.classList.toggle('scrolled', window.scrollY > 50);
        });

        toggle.addEventListener('click', () => {
            links.classList.toggle('open');
        });

        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                links.classList.remove('open');
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');
            });
        });
    }

    // ---- Set Default Date ----
    function setDefaultDate() {
        const dateInput = document.getElementById('lastPeriodDate');
        const today = new Date();
        // Default to ~14 days ago (mid-cycle)
        const defaultDate = new Date(today);
        defaultDate.setDate(defaultDate.getDate() - 14);
        dateInput.value = defaultDate.toISOString().split('T')[0];
    }

    // ---- Form Handling ----
    function initForm() {
        // Flow selector
        document.querySelectorAll('.flow-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.flow-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedFlow = btn.dataset.value;
            });
        });

        // Mood selector
        document.querySelectorAll('.mood-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedMood = btn.dataset.value;
            });
        });

        // Form submit
        document.getElementById('cycleForm').addEventListener('submit', (e) => {
            e.preventDefault();

            const lastPeriodDate = document.getElementById('lastPeriodDate').value;
            const cycleLength = parseInt(document.getElementById('cycleLength').value);
            const periodDuration = parseInt(document.getElementById('periodDuration').value);
            const notes = document.getElementById('notes').value;

            const symptoms = [];
            document.querySelectorAll('#symptomsGrid input:checked').forEach(cb => {
                symptoms.push(cb.value);
            });

            cycleData = {
                lastPeriodDate,
                cycleLength,
                periodDuration,
                flow: selectedFlow,
                mood: selectedMood,
                symptoms,
                notes,
                savedAt: new Date().toISOString()
            };

            localStorage.setItem('floBloomData', JSON.stringify(cycleData));
            updatePredictions(cycleData);
            renderCalendar();
            showToast('✅ Cycle data saved! Predictions updated.');
        });
    }

    // ---- Predictions ----
    function updatePredictions(data) {
        const lastPeriod = new Date(data.lastPeriodDate);
        const cycleLen = data.cycleLength;
        const periodDur = data.periodDuration;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Next period
        const nextPeriod = new Date(lastPeriod);
        nextPeriod.setDate(nextPeriod.getDate() + cycleLen);
        // If nextPeriod is in the past, advance
        while (nextPeriod < today) {
            nextPeriod.setDate(nextPeriod.getDate() + cycleLen);
        }

        const daysUntilPeriod = Math.ceil((nextPeriod - today) / (1000 * 60 * 60 * 24));
        document.getElementById('nextPeriodDate').textContent = formatDate(nextPeriod);
        document.getElementById('nextPeriodCountdown').textContent = daysUntilPeriod === 0 ? 'Starting today!' : `In ${daysUntilPeriod} day${daysUntilPeriod !== 1 ? 's' : ''}`;

        // Ovulation (typically cycle_length - 14)
        const ovulationDay = cycleLen - 14;
        const ovulationDate = new Date(lastPeriod);
        ovulationDate.setDate(ovulationDate.getDate() + ovulationDay);
        while (ovulationDate < today) {
            ovulationDate.setDate(ovulationDate.getDate() + cycleLen);
        }
        document.getElementById('ovulationDate').textContent = formatDate(ovulationDate);
        const daysUntilOvulation = Math.ceil((ovulationDate - today) / (1000 * 60 * 60 * 24));
        document.getElementById('ovulationCountdown').textContent = daysUntilOvulation === 0 ? 'Today!' : `In ${daysUntilOvulation} day${daysUntilOvulation !== 1 ? 's' : ''}`;

        // Fertile window (5 days before ovulation to 1 day after)
        const fertileStart = new Date(ovulationDate);
        fertileStart.setDate(fertileStart.getDate() - 5);
        const fertileEnd = new Date(ovulationDate);
        fertileEnd.setDate(fertileEnd.getDate() + 1);
        document.getElementById('fertileDate').textContent = `${formatDateShort(fertileStart)} – ${formatDateShort(fertileEnd)}`;
        document.getElementById('fertileCountdown').textContent = '6-day window';

        // PMS (7 days before next period)
        const pmsStart = new Date(nextPeriod);
        pmsStart.setDate(pmsStart.getDate() - 7);
        document.getElementById('pmsDate').textContent = `From ${formatDate(pmsStart)}`;
        const daysUntilPMS = Math.ceil((pmsStart - today) / (1000 * 60 * 60 * 24));
        document.getElementById('pmsCountdown').textContent = daysUntilPMS <= 0 ? 'PMS window active' : `In ${daysUntilPMS} day${daysUntilPMS !== 1 ? 's' : ''}`;

        // Current phase
        updateCurrentPhase(data, today);

        // Update hero ring
        updateHeroRing(data, today);
    }

    function updateCurrentPhase(data, today) {
        const lastPeriod = new Date(data.lastPeriodDate);
        const cycleLen = data.cycleLength;
        const periodDur = data.periodDuration;

        // Find current cycle start
        let cycleStart = new Date(lastPeriod);
        while (true) {
            const nextCycle = new Date(cycleStart);
            nextCycle.setDate(nextCycle.getDate() + cycleLen);
            if (nextCycle > today) break;
            cycleStart = nextCycle;
        }

        const dayInCycle = Math.floor((today - cycleStart) / (1000 * 60 * 60 * 24)) + 1;
        const ovulationDay = cycleLen - 14;

        let phase, icon, desc, progressPct, progressText;

        if (dayInCycle <= periodDur) {
            phase = 'Menstrual Phase';
            icon = '🩸';
            desc = 'Your period is here. Rest, hydrate, and be gentle with yourself.';
            progressPct = (dayInCycle / periodDur) * 100;
            progressText = `Day ${dayInCycle} of ${periodDur}`;
        } else if (dayInCycle <= ovulationDay - 3) {
            phase = 'Follicular Phase';
            icon = '🌱';
            desc = 'Your body is preparing for ovulation. Energy levels are rising!';
            const follicularLen = ovulationDay - 3 - periodDur;
            progressPct = ((dayInCycle - periodDur) / follicularLen) * 100;
            progressText = `Day ${dayInCycle - periodDur} of ${follicularLen}`;
        } else if (dayInCycle <= ovulationDay + 2) {
            phase = 'Ovulation Phase';
            icon = '🥚';
            desc = 'Peak fertility! You may feel most energetic and confident.';
            progressPct = ((dayInCycle - (ovulationDay - 3)) / 5) * 100;
            progressText = `Day ${dayInCycle - (ovulationDay - 3)} of 5`;
        } else {
            phase = 'Luteal Phase';
            icon = '🌙';
            desc = 'Progesterone rises. Watch for PMS symptoms and practice self-care.';
            const lutealLen = cycleLen - (ovulationDay + 2);
            progressPct = ((dayInCycle - (ovulationDay + 2)) / lutealLen) * 100;
            progressText = `Day ${dayInCycle - (ovulationDay + 2)} of ${lutealLen}`;
        }

        document.getElementById('phaseName').textContent = phase;
        document.getElementById('phaseIcon').textContent = icon;
        document.getElementById('phaseDesc').textContent = desc;
        document.getElementById('phaseProgressBar').style.width = Math.min(progressPct, 100) + '%';
        document.getElementById('phaseProgressText').textContent = progressText;

        // Update hero ring center
        document.getElementById('currentCycleDay').textContent = `Day ${dayInCycle}`;
        document.getElementById('currentPhase').textContent = phase.replace(' Phase', '');
        document.getElementById('ring-emoji') && (document.getElementById('ring-emoji').textContent = icon);
    }

    function updateHeroRing(data, today) {
        const el = document.querySelector('.ring-emoji');
        if (!el) return;
        const lastPeriod = new Date(data.lastPeriodDate);
        let cycleStart = new Date(lastPeriod);
        while (true) {
            const next = new Date(cycleStart);
            next.setDate(next.getDate() + data.cycleLength);
            if (next > today) break;
            cycleStart = next;
        }
        const dayInCycle = Math.floor((today - cycleStart) / (1000 * 60 * 60 * 24)) + 1;
        if (dayInCycle <= data.periodDuration) el.textContent = '🩸';
        else if (dayInCycle <= data.cycleLength - 17) el.textContent = '🌱';
        else if (dayInCycle <= data.cycleLength - 12) el.textContent = '🥚';
        else el.textContent = '🌙';
    }

    // ---- Calendar ----
    function initCalendar() {
        document.getElementById('prevMonth').addEventListener('click', () => {
            currentCalMonth--;
            if (currentCalMonth < 0) { currentCalMonth = 11; currentCalYear--; }
            renderCalendar();
        });
        document.getElementById('nextMonth').addEventListener('click', () => {
            currentCalMonth++;
            if (currentCalMonth > 11) { currentCalMonth = 0; currentCalYear++; }
            renderCalendar();
        });
        renderCalendar();
    }

    function renderCalendar() {
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        document.getElementById('calMonthTitle').textContent = `${months[currentCalMonth]} ${currentCalYear}`;

        const container = document.getElementById('calendarDays');
        container.innerHTML = '';

        const firstDay = new Date(currentCalYear, currentCalMonth, 1).getDay();
        const daysInMonth = new Date(currentCalYear, currentCalMonth + 1, 0).getDate();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Empty cells
        for (let i = 0; i < firstDay; i++) {
            const empty = document.createElement('div');
            empty.className = 'cal-day empty';
            container.appendChild(empty);
        }

        // Compute cycle events for this month
        const events = computeCalendarEvents(currentCalYear, currentCalMonth, daysInMonth);

        for (let d = 1; d <= daysInMonth; d++) {
            const dayEl = document.createElement('div');
            dayEl.className = 'cal-day';
            dayEl.textContent = d;

            const thisDate = new Date(currentCalYear, currentCalMonth, d);
            thisDate.setHours(0, 0, 0, 0);

            if (thisDate.getTime() === today.getTime()) dayEl.classList.add('today');

            if (events.period.has(d)) dayEl.classList.add('period');
            else if (events.ovulation.has(d)) dayEl.classList.add('ovulation');
            else if (events.fertile.has(d)) dayEl.classList.add('fertile');
            else if (events.pms.has(d)) dayEl.classList.add('pms');

            container.appendChild(dayEl);
        }
    }

    function computeCalendarEvents(year, month, daysInMonth) {
        const events = { period: new Set(), fertile: new Set(), ovulation: new Set(), pms: new Set() };

        const data = cycleData || {
            lastPeriodDate: (() => { const d = new Date(); d.setDate(d.getDate() - 14); return d.toISOString().split('T')[0]; })(),
            cycleLength: 28,
            periodDuration: 5
        };

        const lastPeriod = new Date(data.lastPeriodDate);
        const cycleLen = data.cycleLength;
        const periodDur = data.periodDuration;

        // Generate cycle starts covering this month
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month, daysInMonth);

        // Go back enough cycles
        let cycleStart = new Date(lastPeriod);
        // Rewind if needed
        while (cycleStart > monthStart) {
            cycleStart.setDate(cycleStart.getDate() - cycleLen);
        }

        // Now iterate forward
        for (let c = 0; c < 15; c++) {
            const cs = new Date(cycleStart);
            cs.setDate(cs.getDate() + c * cycleLen);
            if (cs > new Date(monthEnd.getTime() + cycleLen * 86400000)) break;

            // Period days
            for (let p = 0; p < periodDur; p++) {
                const pd = new Date(cs);
                pd.setDate(pd.getDate() + p);
                if (pd.getMonth() === month && pd.getFullYear() === year) {
                    events.period.add(pd.getDate());
                }
            }

            // Ovulation
            const ovDay = cycleLen - 14;
            const ovDate = new Date(cs);
            ovDate.setDate(ovDate.getDate() + ovDay);
            if (ovDate.getMonth() === month && ovDate.getFullYear() === year) {
                events.ovulation.add(ovDate.getDate());
            }

            // Fertile window
            for (let f = -5; f <= 1; f++) {
                const fd = new Date(ovDate);
                fd.setDate(fd.getDate() + f);
                if (fd.getMonth() === month && fd.getFullYear() === year && !events.ovulation.has(fd.getDate())) {
                    events.fertile.add(fd.getDate());
                }
            }

            // PMS (7 days before next period)
            const nextPeriod = new Date(cs);
            nextPeriod.setDate(nextPeriod.getDate() + cycleLen);
            for (let pm = 1; pm <= 7; pm++) {
                const pmd = new Date(nextPeriod);
                pmd.setDate(pmd.getDate() - pm);
                if (pmd.getMonth() === month && pmd.getFullYear() === year &&
                    !events.period.has(pmd.getDate()) && !events.fertile.has(pmd.getDate()) && !events.ovulation.has(pmd.getDate())) {
                    events.pms.add(pmd.getDate());
                }
            }
        }

        // Remove overlaps: period > ovulation > fertile > pms
        events.fertile.forEach(d => { if (events.period.has(d)) events.fertile.delete(d); });
        events.pms.forEach(d => { if (events.period.has(d) || events.fertile.has(d) || events.ovulation.has(d)) events.pms.delete(d); });

        return events;
    }

    // ---- Insights Charts ----
    function initInsightsCharts() {
        buildCycleLengthChart();
        buildPeriodDurationChart();
        buildSymptomBars();
        buildMoodChart();
    }

    function buildCycleLengthChart() {
        const container = document.getElementById('cycleLengthChart');
        const months = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
        let total = 0;

        simulatedHistory.forEach((entry, i) => {
            total += entry.cycleLength;
            const pct = ((entry.cycleLength - 20) / 20) * 100;
            const hue = 330 - (i * 15);
            const item = document.createElement('div');
            item.className = 'bar-item';
            item.innerHTML = `
                <div class="bar" style="height:${pct}%;background:linear-gradient(to top, hsl(${hue},70%,55%), hsl(${hue},80%,70%))" data-value="${entry.cycleLength}"></div>
                <span class="bar-label">${months[i]}</span>
            `;
            container.appendChild(item);
        });

        document.getElementById('avgCycleLength').textContent = Math.round(total / simulatedHistory.length) + ' days';
    }

    function buildPeriodDurationChart() {
        const container = document.getElementById('periodDurationChart');
        const months = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
        let total = 0;

        simulatedHistory.forEach((entry, i) => {
            total += entry.periodDuration;
            const pct = (entry.periodDuration / 10) * 100;
            const hue = 270 + (i * 10);
            const item = document.createElement('div');
            item.className = 'bar-item';
            item.innerHTML = `
                <div class="bar" style="height:${pct}%;background:linear-gradient(to top, hsl(${hue},60%,55%), hsl(${hue},70%,70%))" data-value="${entry.periodDuration}"></div>
                <span class="bar-label">${months[i]}</span>
            `;
            container.appendChild(item);
        });

        document.getElementById('avgPeriodDuration').textContent = Math.round(total / simulatedHistory.length) + ' days';
    }

    function buildSymptomBars() {
        const container = document.getElementById('symptomBars');
        const symptomCount = {};
        const total = simulatedHistory.length;

        simulatedHistory.forEach(entry => {
            entry.symptoms.forEach(s => {
                symptomCount[s] = (symptomCount[s] || 0) + 1;
            });
        });

        const sorted = Object.entries(symptomCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
        const colors = ['#e84393', '#a29bfe', '#55efc4', '#fdcb6e', '#fd79a8'];

        sorted.forEach(([name, count], i) => {
            const pct = Math.round((count / total) * 100);
            const item = document.createElement('div');
            item.className = 'symptom-bar-item';
            item.innerHTML = `
                <span class="symptom-bar-label">${name}</span>
                <div class="symptom-bar-track">
                    <div class="symptom-bar-fill" style="width:${pct}%;background:${colors[i]}"></div>
                </div>
                <span class="symptom-bar-pct">${pct}%</span>
            `;
            container.appendChild(item);
        });
    }

    function buildMoodChart() {
        const container = document.getElementById('moodChart');
        const phases = [
            { label: 'Menstrual', emoji: '😔' },
            { label: 'Follicular', emoji: '🙂' },
            { label: 'Ovulation', emoji: '😊' },
            { label: 'Luteal', emoji: '😐' }
        ];

        phases.forEach(phase => {
            const bar = document.createElement('div');
            bar.className = 'mood-bar';
            bar.innerHTML = `
                <span class="mood-emoji">${phase.emoji}</span>
                <span class="mood-phase-label">${phase.label}</span>
            `;
            container.appendChild(bar);
        });
    }

    // ---- Tips ----
    function initTips() {
        document.querySelectorAll('.tip-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.tip-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.tips-panel').forEach(p => p.classList.remove('active'));
                tab.classList.add('active');
                document.querySelector(`.tips-panel[data-phase="${tab.dataset.phase}"]`).classList.add('active');
            });
        });
    }

    // ---- History Table ----
    function initHistoryTable() {
        const tbody = document.getElementById('historyBody');
        const moodEmojis = { great: '😊', good: '🙂', okay: '😐', low: '😔', terrible: '😢' };

        simulatedHistory.forEach(entry => {
            const row = document.createElement('tr');
            const flowClass = `flow-${entry.flow}`;
            row.innerHTML = `
                <td>${formatDate(new Date(entry.startDate))}</td>
                <td>${entry.cycleLength} days</td>
                <td>${entry.periodDuration} days</td>
                <td><span class="flow-badge ${flowClass}">${capitalize(entry.flow)}</span></td>
                <td><span class="mood-badge">${entry.moodEmoji}</span></td>
                <td>
                    <div class="symptom-tags">
                        ${entry.symptoms.map(s => `<span class="symptom-tag">${s}</span>`).join('')}
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    // ---- Hero Stats Counter ----
    function initHeroStats() {
        const counters = document.querySelectorAll('.stat-number');
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        counters.forEach(c => observer.observe(c));
    }

    function animateCounter(el) {
        const target = parseInt(el.dataset.target);
        let current = 0;
        const step = target / 40;
        const timer = setInterval(() => {
            current += step;
            if (current >= target) {
                current = target;
                clearInterval(timer);
            }
            el.textContent = Math.round(current);
        }, 30);
    }

    // ---- Scroll Animations ----
    function initScrollAnimations() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

        document.querySelectorAll('.glass-card, .section-header, .tip-card, .prediction-card, .chart-card').forEach(el => {
            el.classList.add('fade-in');
            observer.observe(el);
        });
    }

    // ---- Toast ----
    function showToast(message) {
        const toast = document.getElementById('toast');
        document.getElementById('toastMessage').textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3500);
    }

    // ---- Utilities ----
    function formatDate(date) {
        const d = new Date(date);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    function formatDateShort(date) {
        const d = new Date(date);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    function capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

})();
