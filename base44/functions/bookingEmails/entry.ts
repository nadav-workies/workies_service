import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getDevice } from '../../shared/customerDevice.ts';
import { prefFor, prefByToken, setMuted } from '../../shared/bookingEmailPrefs.ts';

// Mute or resume room booking update emails: signed in for your own address, or with the link from an email.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const sr = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));
    const wantsSet = body.action === 'set';
    if (wantsSet && typeof body.muted !== 'boolean') return Response.json({ error: 'בקשה לא תקינה' }, { status: 400 });

    let pref;
    let via = 'app';
    if (body.token) {
      pref = await prefByToken(sr, body.token);
      if (!pref) return Response.json({ error: 'הקישור אינו תקין' }, { status: 404 });
      via = 'email';
    } else {
      const device = await getDevice(sr, body.device_token);
      const user = device || await base44.auth.me().catch(() => null);
      if (!user?.email) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      pref = await prefFor(sr, user.email);
    }
    if (wantsSet) pref = await setMuted(sr, pref, body.muted, via);
    return Response.json({ muted: !!pref.muted, email: body.token ? pref.email.replace(/^(.).*(@.*)$/, '$1•••$2') : pref.email });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}