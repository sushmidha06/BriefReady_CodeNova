export default function handler(req, res) {
  return res.status(200).json({
    ok: true,
    service: 'BriefReady API',
    storage: 'stateless-no-retention',
    timestamp: new Date().toISOString()
  });
}
