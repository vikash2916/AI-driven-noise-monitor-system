/**
 * AI Routes - Complete AI Processing Pipeline (Backend Side)
 * ===========================================================
 * Endpoint : POST /api/ai/analyze
 * Purpose  : Accepts sensor readings + Python AI results,
 *            re-validates classification on the server,
 *            detects anomalies using a server-side rolling window,
 *            stores enriched AI records, and returns the full result.
 *
 * Additional endpoints:
 *   GET /api/ai/latest  — most recent AI-processed reading
 *   GET /api/ai/stats   — aggregate stats over the last N readings
 *   GET /api/ai/history — last 20 AI readings
 */

const express = require('express');
const router = express.Router();

/* ─────────────────────────────────────────────────────────
   In-memory AI data store (works without MongoDB)
   ───────────────────────────────────────────────────────── */
let aiStore = [];       // rolling store of processed readings
const MAX_STORE = 200;  // keep last 200 readings in memory

/* ─────────────────────────────────────────────────────────
   Server-Side AI Helpers
   ───────────────────────────────────────────────────────── */

/**
 * Server-side noise classifier (mirrors Python logic for validation).
 */
function serverClassify(level) {
    if (level < 50) return { label: 'Low', confidence: +(1.0 - level / 100).toFixed(4) };
    if (level < 70) return { label: 'Medium', confidence: +(0.6 + (level - 50) / 100).toFixed(4) };
    return { label: 'High', confidence: +Math.min(0.7 + (level - 70) / 100, 0.99).toFixed(4) };
}

/**
 * Server-side rolling Z-score anomaly detector.
 * Uses last 10 stored readings for mean/std computation.
 */
function serverAnomalyCheck(level) {
    const recent = aiStore.slice(-10).map(r => r.sensor.raw_level_db);
    if (recent.length < 3) return { detected: false, z_score: 0 };

    const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
    const variance = recent.reduce((s, v) => s + (v - mean) ** 2, 0) / recent.length;
    const std = Math.sqrt(variance) || 1;
    const z_score = Math.abs(level - mean) / std;

    return { detected: z_score > 2.0, z_score: +z_score.toFixed(4) };
}

/**
 * Generates a severity score 0–100 combining level + anomaly.
 */
function computeSeverity(level, isAnomaly) {
    let score = (level / 100) * 80;           // base: 80% weight to level
    if (isAnomaly) score += 20;               // anomaly adds up to 20 pts
    return Math.min(Math.round(score), 100);
}

/**
 * Human-readable recommendation based on classification + anomaly.
 */
function buildRecommendation(classification, isAnomaly, trend) {
    if (isAnomaly && classification === 'High')
        return 'CRITICAL: Immediate investigation required. Emergency noise event suspected.';
    if (isAnomaly)
        return 'WARNING: Anomalous reading detected. Verify sensor integrity.';
    if (classification === 'High')
        return 'High noise levels detected. Consider sound-dampening measures.';
    if (classification === 'Medium' && trend === 'increasing')
        return 'Noise trending upward. Monitor closely and prepare mitigation.';
    if (classification === 'Low')
        return 'Environment within safe noise parameters. No action required.';
    return 'Noise levels stable. Continuous monitoring active.';
}

/* ─────────────────────────────────────────────────────────
   POST /api/ai/analyze
   Accepts full AI payload from Python simulator,
   re-processes + enriches on the server, returns result.
   ───────────────────────────────────────────────────────── */
router.post('/analyze', (req, res) => {
    try {
        const body = req.body;

        // ── Validate required fields ──────────────────
        if (!body || !body.sensor || body.sensor.raw_level_db === undefined) {
            return res.status(400).json({
                success: false,
                error: 'Missing required field: sensor.raw_level_db'
            });
        }

        const level = parseFloat(body.sensor.raw_level_db);
        if (isNaN(level) || level < 0 || level > 200) {
            return res.status(400).json({
                success: false,
                error: 'Invalid noise level. Must be a number between 0 and 200.'
            });
        }

        // ── Step 1: Receive sensor input ──────────────
        const sensor = {
            raw_level_db: level,
            location: body.sensor.location || 'Unknown Sensor'
        };

        // ── Step 2: Server-side classification ────────
        const serverClass = serverClassify(level);
        const clientClass = body.ai_results?.classification || null;
        const classMatch = clientClass === serverClass.label;

        // ── Step 3: Server-side anomaly check ─────────
        const anomaly = serverAnomalyCheck(level);

        // ── Step 4: Merge trend from client ───────────
        const trend = body.ai_results?.trend || { direction: 'stable', slope: 0 };

        // ── Step 5: Prediction from client (pass-through) ─
        const prediction = body.ai_results?.prediction || { next_reading_db: null };

        // ── Step 6: Compute severity + recommendation ─
        const severity = computeSeverity(level, anomaly.detected);
        const recommendation = buildRecommendation(serverClass.label, anomaly.detected, trend.direction);

        // ── Step 7: Build enriched response record ────
        const processedRecord = {
            reading_id: body.reading_id || Date.now(),
            timestamp: body.timestamp || new Date().toISOString(),
            received_at: new Date().toISOString(),
            sensor,
            pipeline: {
                step1_input: { level_db: level },
                step2_classification: {
                    label: serverClass.label,
                    confidence: serverClass.confidence,
                    client_sent: clientClass,
                    match: classMatch
                },
                step3_anomaly: {
                    detected: anomaly.detected,
                    z_score: anomaly.z_score,
                    severity: severity
                },
                step4_trend: trend,
                step5_prediction: prediction,
                step6_recommendation: recommendation,
                step7_stored: true
            }
        };

        // ── Store in rolling in-memory array ──────────
        aiStore.push(processedRecord);
        if (aiStore.length > MAX_STORE) aiStore.shift();

        // ── Return enriched result ─────────────────────
        return res.status(201).json({
            success: true,
            message: 'AI pipeline processed successfully',
            data: processedRecord
        });

    } catch (err) {
        console.error('[AI Route Error]', err.message);
        return res.status(500).json({ success: false, error: err.message });
    }
});

/* ─────────────────────────────────────────────────────────
   GET /api/ai/latest
   Returns the most recent AI-processed reading.
   ───────────────────────────────────────────────────────── */
router.get('/latest', (req, res) => {
    if (aiStore.length === 0) {
        return res.json({ success: true, data: null, message: 'No readings yet.' });
    }
    return res.json({ success: true, data: aiStore[aiStore.length - 1] });
});

/* ─────────────────────────────────────────────────────────
   GET /api/ai/history
   Returns last 20 AI-processed readings (newest first).
   ───────────────────────────────────────────────────────── */
router.get('/history', (req, res) => {
    const limit = parseInt(req.query.limit) || 20;
    const history = [...aiStore].reverse().slice(0, limit);
    return res.json({ success: true, count: history.length, data: history });
});

/* ─────────────────────────────────────────────────────────
   GET /api/ai/stats
   Returns aggregate statistics over stored readings.
   ───────────────────────────────────────────────────────── */
router.get('/stats', (req, res) => {
    if (aiStore.length === 0) {
        return res.json({ success: true, data: null, message: 'No readings yet.' });
    }

    const levels = aiStore.map(r => r.sensor.raw_level_db);
    const totalCount = aiStore.length;
    const avgLevel = +(levels.reduce((a, b) => a + b, 0) / totalCount).toFixed(2);
    const maxLevel = +Math.max(...levels).toFixed(2);
    const minLevel = +Math.min(...levels).toFixed(2);
    const anomalyCount = aiStore.filter(r => r.pipeline.step3_anomaly.detected).length;

    const classCount = aiStore.reduce((acc, r) => {
        const cls = r.pipeline.step2_classification.label;
        acc[cls] = (acc[cls] || 0) + 1;
        return acc;
    }, { Low: 0, Medium: 0, High: 0 });

    return res.json({
        success: true,
        data: {
            total_readings: totalCount,
            avg_level_db: avgLevel,
            max_level_db: maxLevel,
            min_level_db: minLevel,
            anomaly_count: anomalyCount,
            anomaly_rate: +((anomalyCount / totalCount) * 100).toFixed(1) + '%',
            classification_counts: classCount
        }
    });
});

/* ─────────────────────────────────────────────────────────
   GET /api/ai/pipeline-demo
   Runs a full AI pipeline demo in-process (no Python needed)
   and returns a step-by-step breakdown for demo/testing.
   ───────────────────────────────────────────────────────── */
router.get('/pipeline-demo', (req, res) => {
    const level = parseFloat(req.query.level) || +(Math.random() * 80 + 20).toFixed(2);

    const sensor = { raw_level_db: level, location: 'Demo Sensor' };
    const classification = serverClassify(level);
    const anomaly = serverAnomalyCheck(level);
    const severity = computeSeverity(level, anomaly.detected);
    const trend = { direction: 'stable', slope: 0 };
    const prediction = { next_reading_db: +(level + (Math.random() * 4 - 2)).toFixed(2) };
    const recommendation = buildRecommendation(classification.label, anomaly.detected, 'stable');

    return res.json({
        success: true,
        message: 'AI Pipeline Demo — all 7 steps executed server-side',
        pipeline: [
            { step: 1, name: 'Sensor Input', result: sensor },
            { step: 2, name: 'Classification', result: classification },
            { step: 3, name: 'Anomaly Detection', result: { ...anomaly, severity } },
            { step: 4, name: 'Trend Analysis', result: trend },
            { step: 5, name: 'Prediction', result: prediction },
            { step: 6, name: 'Recommendation', result: { text: recommendation } },
            { step: 7, name: 'Stored & Returned', result: { stored: false, note: 'Demo only — not stored' } }
        ]
    });
});

module.exports = router;
