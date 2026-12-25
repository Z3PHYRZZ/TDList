import {useEffect, useRef, useState} from 'react';
import type {Attachment} from '../types';
import {fmtSize, getAttachmentUrl, removeStoredAttachment, saveAttachmentFile} from '../lib/attachmentStore';
import {appRepo} from '../data/appRepo';
import {isTauriRuntime} from '../data/taskRepo';
import {open as openPath} from '@tauri-apps/plugin-shell';
import {Download, FileAudio, Mic, Plus, Square, X} from './icons';
import {AttachmentMedia} from './AttachmentMedia';

export function AttachmentItem({att, onRemoved, showTaskTitle}: {
  att: Attachment;
  onRemoved: () => void;
  showTaskTitle?: string;
}) {
  const remove = async () => {
    try {
      await removeStoredAttachment(att);
      onRemoved();
    } catch (e) {
      onRemoved();
      console.error('Failed to remove attachment', e);
    }
  };

  const openExternal = async () => {
    if (isTauriRuntime()) {
      try {
        const p = await appRepo.openAttachment(att.id);
        await openPath(p);
        return;
      } catch { /* fall through to download */ }
    }
    const url = await getAttachmentUrl(att);
    const a = document.createElement('a');
    a.href = url; a.download = att.name;
    document.body.appendChild(a); a.click(); a.remove();
  };

  return (
    <div className="td-att-card">
      <AttachmentMedia att={att} />
      <div className="td-att-card__body">
        <span className="td-att-card__name" title={att.name}>{att.name}</span>
        <span className="td-att__size">
          {fmtSize(att.size)}{showTaskTitle ? ` · ${showTaskTitle}` : ''}
        </span>
        <div className="td-att-card__actions">
          <button type="button" className="td-chip td-chip--sm" onClick={() => void openExternal()} aria-label={`Download or open ${att.name}`}>
            <Download size={13} /> Open
          </button>
          <button type="button" className="td-row__action" aria-label={`Remove ${att.name}`} onClick={() => void remove()}>
            <X size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export interface PendingFile {
  localId: string;
  file: File;
}

export function AttachmentPicker({taskId, pending, onPendingChange, saved, onSavedChange}: {
  taskId?: string;
  pending: PendingFile[];
  onPendingChange: (files: PendingFile[]) => void;
  saved: Attachment[];
  onSavedChange: () => void;
}) {
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const audioFileRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setSeconds(s => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
  }, []);

  const handleFiles = async (picked: File[]) => {
    if (!picked.length) return;
    setError(null);
    if (!taskId) {
      onPendingChange([...pending, ...picked.map(file => ({localId: crypto.randomUUID(), file}))]);
      return;
    }
    setBusy(true);
    try {
      for (const file of picked) await saveAttachmentFile(taskId, file);
      onSavedChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const startVoice = async () => {
    setError(null);
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      audioFileRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      streamRef.current = stream;
      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const mimeType = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) ?? '';
      const rec = mimeType ? new MediaRecorder(stream, {mimeType}) : new MediaRecorder(stream);
      recorderRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const type = rec.mimeType || 'audio/webm';
        const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
        const file = new File(chunksRef.current, `voice-note-${stamp}.${ext}`, {type});
        void handleFiles([file]);
        stream.getTracks().forEach(t => t.stop());
        streamRef.current = null;
        setRecording(false);
      };
      setSeconds(0);
      setRecording(true);
      rec.start();
    } catch (e) {
      setRecording(false);
      setError(`Microphone unavailable (${e instanceof Error ? e.message : String(e)}). Use File to pick an audio recording instead.`);
    }
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <div className="td-att-picker">
      <div className="td-att-picker__head">
        <span className="td-editor__label">Attachments</span>
        {busy && <span className="td-muted">Saving…</span>}
      </div>
      <div className="td-att-picker__buttons">
        <button type="button" className="td-chip" disabled={recording || busy} onClick={() => photoRef.current?.click()}>Photo</button>
        <button type="button" className="td-chip" disabled={recording || busy} onClick={() => videoRef.current?.click()}>Video</button>
        <button type="button" className="td-chip" disabled={recording || busy} onClick={() => fileRef.current?.click()}>File</button>
        <button type="button" className="td-chip" data-active={recording || undefined} disabled={busy} onClick={() => void startVoice()} aria-label={recording ? 'Stop voice recording' : 'Record voice note'}>
          {recording ? <Square size={14} /> : <Mic size={14} />} {recording ? `Stop ${mm}:${ss}` : 'Voice'}
        </button>
      </div>
      {recording && <div className="td-rec-indicator" role="status"><span className="td-rec-dot" aria-hidden="true" /> Recording voice note… {mm}:{ss}</div>}
      <input ref={photoRef} type="file" accept="image/*" hidden onChange={e => { void handleFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
      <input ref={videoRef} type="file" accept="video/*" hidden onChange={e => { void handleFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
      <input ref={fileRef} type="file" hidden onChange={e => { void handleFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
      <input ref={audioFileRef} type="file" accept="audio/*" hidden onChange={e => { void handleFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
      {error && <div className="td-error" role="alert">{error}</div>}
      {pending.length > 0 && (
        <div className="td-pending-atts">
          {pending.map(p => (
            <div key={p.localId} className="td-pending-att">
              <FileAudio size={14} />
              <span className="td-pending-att__name">{p.file.name}</span>
              <span className="td-att__size">{fmtSize(p.file.size)}</span>
              <button type="button" className="td-row__action" aria-label={`Remove pending ${p.file.name}`}
                onClick={() => onPendingChange(pending.filter(x => x.localId !== p.localId))}>
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      {saved.length > 0 && (
        <div className="td-att-grid">
          {saved.map(a => <AttachmentItem key={a.id} att={a} onRemoved={onSavedChange} />)}
        </div>
      )}
      {!taskId && pending.length === 0 && (
        <p className="td-muted td-att-hint"><Plus size={12} /> Files attach to this task and appear in Files after you tap Add task.</p>
      )}
    </div>
  );
}
