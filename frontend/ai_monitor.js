/**
 * AI Noise Monitor Engine — ai_monitor.js
 * Pure browser-based AI that analyzes noise pollution without IoT hardware or sensors.
 * Uses probabilistic models, statistical analysis, and ML techniques
 * to simulate and analyze environmental noise patterns across urban zones.
 */

class AINoiseEngine {
    constructor() {
        this.history      = [];
        this.maxHistory   = 50;
        this.anomalyWindow = 10;
        this.trendWindow   = 8;
        this.listeners    = [];
        this.isRunning    = false;
        this.interval     = null;
        this.readingCount = 0;

        // Extended zone definitions — no hardware/sensor terminology
        this.locationPatterns = {
            'Urban Zone A':   { base: 65, variance: 20, peaks: [8, 12, 17, 21], desc: 'City center' },
            'Residential B':  { base: 45, variance: 14, peaks: [7, 13, 18],     desc: 'Residential area' },
            'Industrial C':   { base: 78, variance: 18, peaks: [6, 10, 14, 22], desc: 'Heavy industrial' },
            'School Zone D':  { base: 55, variance: 26, peaks: [8, 12, 15, 17], desc: 'Educational zone' },
            'Highway E':      { base: 72, variance: 16, peaks: [7, 8, 17, 18],  desc: 'Highway corridor' },
            'Park Zone F':    { base: 38, variance: 12, peaks: [10, 16],        desc: 'Green space' },
        };

        this.currentLocation = 'Urban Zone A';
    }

    /** Get time-of-day contextual factor */
    _getTimeContext() {
        const hour = new Date().getHours();
        if (hour >= 0  && hour < 5)  return { factor: 0.45, label: 'Night — Low Activity',  icon: '🌙' };
        if (hour >= 5  && hour < 7)  return { factor: 0.75, label: 'Early Morning',          icon: '🌅' };
        if (hour >= 7  && hour < 9)  return { factor: 1.18, label: 'Morning Rush Hour',      icon: '🚗' };
        if (hour >= 9  && hour < 12) return { factor: 1.0,  label: 'Mid Morning',            icon: '☀️' };
        if (hour >= 12 && hour < 14) return { factor: 1.12, label: 'Noon Peak',              icon: '🔆' };
        if (hour >= 14 && hour < 17) return { factor: 0.88, label: 'Afternoon',              icon: '🕑' };
        if (hour >= 17 && hour < 20) return { factor: 1.22, label: 'Evening Rush Hour',      icon: '🚕' };
        if (hour >= 20 && hour < 22) return { factor: 0.75, label: 'Evening Wind-Down',      icon: '🌆' };
        return                              { factor: 0.5,  label: 'Late Night',             icon: '🌃' };
    }

    /** Step 1: Probabilistic noise level generation */
    generateNoiseLevel() {
        const ctx    = this._getTimeContext();
        const pat    = this.locationPatterns[this.currentLocation];
        const base   = pat.base * ctx.factor;
        const hour   = new Date().getHours();
        const isPeak = pat.peaks.some(p => Math.abs(hour - p) <= 1);

        // Spike probability: higher during peaks
        const spikeProbability = isPeak ? 0.28 : 0.08;
        const spike = Math.random() < spikeProbability;

        let level;
        if (spike) {
            // Spike: sudden loud event
            level = base + pat.variance * (0.85 + Math.random() * 0.65);
        } else {
            // Normal: Gaussian noise around base
            const gaussNoise = this._boxMullerGaussian() * (pat.variance * 0.42);
            level = base + gaussNoise;
        }

        // Exponential smoothing with previous value (reduces abrupt jumps)
        if (this.history.length > 0) {
            const prev = this.history[this.history.length - 1].level;
            level = level * 0.68 + prev * 0.32;
        }

        return Math.round(Math.max(15, Math.min(112, level)) * 10) / 10;
    }

    /** Box-Muller transform for Gaussian noise */
    _boxMullerGaussian() {
        let u = 0, v = 0;
        while (u === 0) u = Math.random();
        while (v === 0) v = Math.random();
        return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    }

    /** Step 2: Multi-band noise classification */
    classify(level) {
        if (level < 35)  return { label: 'Silent',    band: 0, color: '#10b981', confidence: this._conf(level, 0,   35) };
        if (level < 50)  return { label: 'Low',       band: 1, color: '#10b981', confidence: this._conf(level, 35,  50) };
        if (level < 65)  return { label: 'Moderate',  band: 2, color: '#f59e0b', confidence: this._conf(level, 50,  65) };
        if (level < 80)  return { label: 'High',      band: 3, color: '#ef4444', confidence: this._conf(level, 65,  80) };
        if (level < 95)  return { label: 'Very High', band: 4, color: '#ef4444', confidence: this._conf(level, 80,  95) };
        return                   { label: 'Critical', band: 5, color: '#dc2626', confidence: 0.97 };
    }

    _conf(level, lo, hi) {
        const mid = (lo + hi) / 2;
        const d = Math.abs(level - mid) / ((hi - lo) / 2);
        return Math.round((0.68 + (0.30 * (1 - Math.min(d, 1)))) * 100) / 100;
    }

    /** Step 3: Z-score anomaly detection */
    detectAnomaly(level) {
        const window = this.history.slice(-this.anomalyWindow).map(h => h.level);
        if (window.length < 4) return { isAnomaly: false, zScore: 0, severity: 'none' };

        const mean     = window.reduce((a, b) => a + b, 0) / window.length;
        const variance = window.reduce((s, x) => s + (x - mean) ** 2, 0) / window.length;
        const std      = Math.sqrt(variance) || 1;
        const zScore   = Math.abs(level - mean) / std;

        let severity = 'none';
        if (zScore > 3.5) severity = 'critical';
        else if (zScore > 2.5) severity = 'high';
        else if (zScore > 2.0) severity = 'moderate';

        return { isAnomaly: zScore > 2.0, zScore: Math.round(zScore * 100) / 100, severity };
    }

    /** Step 4: Linear regression trend analysis */
    analyzeTrend() {
        const window = this.history.slice(-this.trendWindow).map(h => h.level);
        const n = window.length;
        if (n < 3) return { direction: 'stable', slope: 0, percent: 0 };

        const xMean = (n - 1) / 2;
        const yMean = window.reduce((a, b) => a + b, 0) / n;
        const num   = window.reduce((s, v, i) => s + (i - xMean) * (v - yMean), 0);
        const den   = window.reduce((s, _, i) => s + (i - xMean) ** 2, 0);
        const slope = den !== 0 ? num / den : 0;

        const percent = yMean !== 0 ? (slope / yMean) * 100 : 0;
        let direction = 'stable';
        if (slope >  1.3) direction = 'rising';
        if (slope < -1.3) direction = 'falling';

        return { direction, slope: Math.round(slope * 100) / 100, percent: Math.round(percent * 10) / 10 };
    }

    /** Step 5: EWMA prediction */
    predictNext() {
        if (this.history.length < 3) return null;
        const trend = this.analyzeTrend();
        const last  = this.history[this.history.length - 1].level;

        const alpha = 0.3;
        let ewma = this.history[0].level;
        for (const h of this.history.slice(1)) {
            ewma = alpha * h.level + (1 - alpha) * ewma;
        }

        const predicted = ewma * 0.58 + last * 0.42 + trend.slope * 0.75;
        return Math.round(Math.max(15, Math.min(112, predicted)) * 10) / 10;
    }

    /** Step 6: AI insight generation */
    generateInsight(classification, anomaly, trend) {
        const c = classification.label;
        const a = anomaly.isAnomaly;
        const t = trend.direction;

        if (a && (c === 'Critical' || c === 'Very High')) {
            return { type: 'CRITICAL ANOMALY', icon: '🚨', color: '#ef4444',
                     rec: 'Immediate investigation required. Abnormal spike detected by AI.' };
        }
        if (a) {
            return { type: 'ANOMALY DETECTED', icon: '⚠️', color: '#f59e0b',
                     rec: `Unusual pattern observed. Z-score ${anomaly.zScore} exceeds threshold.` };
        }
        if (c === 'Critical') {
            return { type: 'CRITICAL NOISE', icon: '🔴', color: '#ef4444',
                     rec: 'Noise is dangerously high. Immediate mitigation action needed.' };
        }
        if (c === 'Very High' || c === 'High') {
            return { type: 'HIGH NOISE ALERT', icon: '🔴', color: '#ef4444',
                     rec: 'Noise exceeds safe limits. Consider barriers or source reduction.' };
        }
        if (c === 'Moderate' && t === 'rising') {
            return { type: 'RISING TREND', icon: '🟡', color: '#f59e0b',
                     rec: 'Noise trending upward. Preventive action recommended.' };
        }
        if (c === 'Moderate') {
            return { type: 'MODERATE NOISE', icon: '🟡', color: '#f59e0b',
                     rec: 'Within tolerable range. Continue monitoring closely.' };
        }
        return { type: 'NORMAL LEVELS', icon: '🟢', color: '#10b981',
                 rec: 'Noise within safe parameters. AI engine monitoring.' };
    }

    /** Full AI pipeline */
    processPipeline() {
        this.readingCount++;
        const level          = this.generateNoiseLevel();
        const classification = this.classify(level);
        const anomaly        = this.detectAnomaly(level);
        const trend          = this.analyzeTrend();
        const predicted      = this.predictNext();
        const insight        = this.generateInsight(classification, anomaly, trend);
        const timeCtx        = this._getTimeContext();
        const pollutionIndex = this._computePollutionIndex(level, anomaly, trend);

        const reading = {
            id:             this.readingCount,
            timestamp:      new Date(),
            level,
            classification,
            anomaly,
            trend,
            predicted,
            insight,
            timeContext:    timeCtx,
            location:       this.currentLocation,
            pollutionIndex,
        };

        this.history.push(reading);
        if (this.history.length > this.maxHistory) this.history.shift();

        this.listeners.forEach(fn => fn(reading));
        return reading;
    }

    /** Noise Pollution Index: 0–100 */
    _computePollutionIndex(level, anomaly, trend) {
        let idx = (level / 112) * 78;
        if (anomaly.isAnomaly) idx += anomaly.zScore * 3.5;
        if (trend.direction === 'rising') idx += 6;
        return Math.round(Math.min(100, Math.max(0, idx)));
    }

    start(intervalMs = 2500) {
        if (this.isRunning) return;
        this.isRunning = true;
        this.processPipeline();
        this.interval = setInterval(() => this.processPipeline(), intervalMs);
    }

    stop() {
        if (this.interval) clearInterval(this.interval);
        this.isRunning = false;
        this.interval  = null;
    }

    onReading(fn)    { this.listeners.push(fn); }
    setLocation(loc) { if (this.locationPatterns[loc]) this.currentLocation = loc; }
    getHistory(n=20) { return this.history.slice(-n); }

    getStats() {
        if (this.history.length === 0) return null;
        const levels = this.history.map(h => h.level);
        return {
            avg:    Math.round(levels.reduce((a, b) => a + b, 0) / levels.length * 10) / 10,
            max:    Math.max(...levels),
            min:    Math.min(...levels),
            stdDev: this._stdDev(levels),
        };
    }

    _stdDev(arr) {
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        return Math.round(Math.sqrt(arr.reduce((s, x) => s + (x - mean) ** 2, 0) / arr.length) * 10) / 10;
    }
}

// Global singleton
window.AIEngine = new AINoiseEngine();
