import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Share links for user-guide videos (GuideVideo).
// Public action (by token): load.  Staff actions: enable, disable.
// A shared guide opens at /g/:token without sign-in, whatever its audience in the app.

const STAFF_ROLES = ['service_manager', 'sales_manager', 'operations_manager', 'collections_manager', 'maintenance_manager'];
const isStaff = (u) => !!u && (['admin', 'manager'].includes(u.role) || STAFF_ROLES.includes(u.internal_role));
const newToken = () => crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '').slice(0, 8);

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const db = base44.asServiceRole.entities;
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || '');

    if (action === 'load') {
      const token = String(body?.token || '').trim().slice(0, 100);
      if (token.length < 16) return Response.json({ ok: false, error: 'not_found' }, { status: 404 });
      const [v] = await db.GuideVideo.filter({ share_token: token });
      if (!v || !v.share_enabled || v.published === false || !v.video_url) return Response.json({ ok: false, error: 'not_found' }, { status: 404 });
      return Response.json({ ok: true, guide: {
        title: v.title, folder: v.folder, summary: v.summary || '', steps: v.steps || [], chapters: v.chapters || [], video_url: v.video_url,
      } });
    }

    if (action === 'enable' || action === 'disable') {
      const user = await base44.auth.me().catch(() => null);
      if (!isStaff(user)) return Response.json({ ok: false, error: 'Forbidden' }, { status: 403 });
      const id = String(body?.id || '');
      const v = id && await db.GuideVideo.get(id).catch(() => null);
      if (!v) return Response.json({ ok: false, error: 'not_found' }, { status: 404 });
      if (action === 'disable') {
        await db.GuideVideo.update(v.id, { share_enabled: false });
        return Response.json({ ok: true, share_enabled: false });
      }
      if (!v.video_url) return Response.json({ ok: false, error: 'אין עדיין סרטון במדריך הזה' }, { status: 409 });
      const share_token = v.share_token || newToken();
      await db.GuideVideo.update(v.id, { share_token, share_enabled: true });
      return Response.json({ ok: true, share_enabled: true, share_token });
    }

    return Response.json({ ok: false, error: 'unknown action' }, { status: 400 });
  } catch (_e) {
    return Response.json({ ok: false, error: 'אירעה שגיאה. נסו שוב בעוד רגע.' }, { status: 500 });
  }
});
