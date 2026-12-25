import {useEffect, useState} from 'react';
import type {Attachment} from '../types';
import {getAttachmentUrl} from '../lib/attachmentStore';
import {FileAudio, FileVideo, Image, Paperclip} from './icons';

export function AttachmentIcon({mime}: {mime: string | null}) {
  const m = mime ?? '';
  if (m.startsWith('image/')) return <Image size={15} />;
  if (m.startsWith('audio/')) return <FileAudio size={15} />;
  if (m.startsWith('video/')) return <FileVideo size={15} />;
  return <Paperclip size={15} />;
}

/** Inline preview with reserved aspect box (no layout shift) and resolved object URL. */
export function AttachmentMedia({att}: {att: Attachment}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setUrl(null); setFailed(false);
    getAttachmentUrl(att).then(u => { if (alive) setUrl(u); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [att]);

  const mime = att.mime ?? '';
  if (mime.startsWith('image/')) {
    return (
      <div className="td-att-media">
        {url ? <img src={url} alt={att.name} loading="lazy" /> : <AttachmentIcon mime={mime} />}
      </div>
    );
  }
  if (mime.startsWith('audio/')) {
    return url ? <audio className="td-att-audio" controls src={url} preload="metadata" /> : <AttachmentIcon mime={mime} />;
  }
  if (mime.startsWith('video/')) {
    return (
      <div className="td-att-media">
        {url ? <video src={url} controls playsInline preload="metadata" /> : <AttachmentIcon mime={mime} />}
      </div>
    );
  }
  return (
    <div className="td-att-generic">
      <AttachmentIcon mime={mime} />
      <span>{failed ? 'Preview unavailable' : (att.name.split('.').pop() || 'file').toUpperCase()}</span>
    </div>
  );
}
