import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ChevronDown, Plus, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../api';
import DropUpload from './DropUpload';
import ConfirmDialog from './ConfirmDialog';
import DeleteAllDialog from './DeleteAllDialog';
import useAutoSave from '../hooks/useAutoSave';
import { cloudinaryBackgroundRemovalUrl } from '../../../shared/cloudinaryBackgroundRemoval.js';

const sectionDefaults = {
  pro: {
    hero: { eyebrow: '', headline: '', subheadline: '', typingWords: [], photoURL: '', photoPublicId: '', photoAlt: '', removePhotoBackground: false, showResumeButton: true, resumeButtonText: 'View resume', cta1: { text: '', url: '' }, cta2: { text: '', url: '' }, buttons: [] },
    about: { title: '', eyebrow: '', bio: '', photoURL: '', photoPublicId: '', photoAlt: '', removePhotoBackground: false, stats: [], tags: [] },
    skills: [],
    projects: [],
    hobby: { title: '', subtitle: '', photos: [], ctaText: '', ctaURL: '' },
    resume: { fileURL: '', publicId: '', updatedAt: '' },
    seo: { title: '', desc: '', ogImage: '', keywords: '' }
  },
  photo: {
    hero: { kicker: '', tagline: '', subtitle: '', bgURL: '', bgPublicId: '' },
    gallery: [],
    stories: [],
    reels: [],
    videos: [],
    categories: { gallery: [], stories: [], reels: [], videos: [] },
    clients: [],
    about: { title: '', openingLine: '', bio: '', photoURL: '', photoPublicId: '', photoAlt: '', gear: [], availability: '' },
    seo: { title: '', desc: '', ogImage: '', keywords: '' }
  }
};

const sectionLabels = {
  hero: 'Hero content',
  about: 'About content',
  skills: 'Skill groups',
  projects: 'Projects',
  hobby: 'Hobby content',
  resume: 'Resume',
  gallery: 'Gallery photos',
  stories: 'Stories',
  reels: 'Reels',
  videos: 'Video projects',
  categories: 'Photo categories',
  clients: 'Clients',
  seo: 'Search and social previews'
};

const fieldLabels = {
  eyebrow: 'Eyebrow', headline: 'Headline', subheadline: 'Subheadline', typingWords: 'Rotating words',
  cta1: 'Primary button', cta2: 'Secondary button', buttons: 'Additional hero buttons', text: 'Button text', url: 'Link URL',
  title: 'Title', desc: 'Description', bio: 'Biography', subtitle: 'Subtitle', category: 'Category',
  items: 'Items', name: 'Name', value: 'Value', label: 'Label', tags: 'Tags',
  photoURL: 'Photo', photoPublicId: 'Photo asset ID',   photoAlt: 'Photo alt text', stats: 'Statistics',
  removePhotoBackground: 'Automatically remove photo background', showResumeButton: 'Show resume button', resumeButtonText: 'Resume button text',
  src: 'Photo', publicId: 'Asset ID', alt: 'Alt text',
  imageURL: 'Project image', imagePublicId: 'Image asset ID', liveURL: 'Project website URL',
  githubURL: 'Source-code URL', featured: 'Featured project', story: 'Story text',
  image: 'Story photo', videoURL: 'Video URL',
  videoPublicId: 'Video asset ID', thumb: 'Video thumbnail', thumbPublicId: 'Thumbnail asset ID',
  poster: 'Video poster image', logoURL: 'Logo image', logoPublicId: 'Logo asset ID',
  bgURL: 'Hero background image', bgPublicId: 'Background asset ID', kicker: 'Small heading',
  tagline: 'Main heading', openingLine: 'Opening line', availability: 'Availability text',
  gear: 'Equipment list', photos: 'Photos', ctaText: 'Button text', ctaURL: 'Button link',
  fileURL: 'Resume file URL', updatedAt: 'Last updated', maintenanceMsg: 'Maintenance message',
  ogImage: 'Social preview image', keywords: 'Search keywords',
  crossLinkToPhoto: 'Photography portfolio URL', crossLinkToPro: 'Developer portfolio URL'
};

function mergeDefaults(defaultValue, currentValue) {
  if (Array.isArray(defaultValue)) return Array.isArray(currentValue) ? currentValue : defaultValue;
  if (defaultValue && typeof defaultValue === 'object') {
    const current = currentValue && typeof currentValue === 'object' && !Array.isArray(currentValue) ? currentValue : {};
    return Object.fromEntries(Object.keys({ ...defaultValue, ...current }).map((key) => [
      key,
      key in defaultValue ? mergeDefaults(defaultValue[key], current[key]) : current[key]
    ]));
  }
  return currentValue ?? defaultValue;
}

function humanize(value) {
  return fieldLabels[value] || value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (letter) => letter.toUpperCase());
}

function emptyItem(key, site) {
  if (key === 'projects') return { id: crypto.randomUUID(), title: '', desc: '', tags: [], skills: [], category: '', liveURL: '', githubURL: '', imageURL: '', imagePublicId: '', featured: false };
  if (key === 'skills') return { category: '', items: [{ name: '' }] };
  if (key === 'gallery') return { id: crypto.randomUUID(), src: '', publicId: '', alt: '', category: '', title: '' };
  if (key === 'stories') return { id: crypto.randomUUID(), image: '', imagePublicId: '', title: '', story: '', category: '' };
  if (key === 'reels' || key === 'videos') return { id: crypto.randomUUID(), thumb: '', thumbPublicId: '', title: '', category: '', videoURL: '', videoPublicId: '' };
  if (key === 'clients') return { id: crypto.randomUUID(), name: '', logoURL: '', logoPublicId: '' };
  if (key === 'photos') return { src: '', publicId: '', caption: '' };
  if (key === 'stats') return { label: '', value: '' };
  if (key === 'buttons') return { text: '', url: '' };
  if (key === 'items') return site === 'pro' ? { name: '' } : '';
  return '';
}

function uploadFolder(site, section, key) {
  if (section === 'resume') return 'documents';
  if (key.toLowerCase().includes('video')) return 'photo-videos';
  return site === 'pro' ? 'pro-portfolio' : 'photo-gallery';
}

function isMediaField(key) {
  return /(?:URL|src|image|thumb|poster)$/i.test(key) && !/githubURL|liveURL|ctaURL|crossLink/i.test(key);
}

function mediaIdField(key) {
  return {
    src: 'publicId', image: 'imagePublicId', imageURL: 'imagePublicId', photoURL: 'photoPublicId',
    bgURL: 'bgPublicId', videoURL: 'videoPublicId', thumb: 'thumbPublicId', poster: 'posterPublicId',
    logoURL: 'logoPublicId', fileURL: 'publicId'
  }[key];
}

function hasSectionContent(value) {
  if (Array.isArray(value)) return value.length > 0;
  return Boolean(value && typeof value === 'object' && Object.keys(value).length);
}

function OptionsOrCustomField({ value, options, label, onChange }) {
  const [customMode, setCustomMode] = useState(false);
  const isCustom = customMode || Boolean(value && !options.includes(value));

  useEffect(() => {
    if (value && options.includes(value)) setCustomMode(false);
  }, [options, value]);

  return <>
    <select value={isCustom ? '__custom__' : value ?? ''} onChange={(event) => {
      if (event.target.value === '__custom__') {
        setCustomMode(true);
        onChange('');
      } else {
        setCustomMode(false);
        onChange(event.target.value);
      }
    }}>
      <option value="">Select {label.toLowerCase()}</option>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
      <option value="__custom__">Add {label.toLowerCase()}…</option>
    </select>
    {isCustom && <input type="text" value={value ?? ''} onChange={(event) => onChange(event.target.value)} placeholder={`New ${label.toLowerCase()}`} />}
  </>;
}

function isProProfilePhoto(site, section, key) {
  return site === 'pro' && (section === 'hero' || section === 'about') && key === 'photoURL';
}

function ObjectFields({
  value, path, site, section, onChange, onUpload,
  categoryOptions = [], skillOptions = [], projectCategoryOptions = [], skillGroupCategoryOptions = []
}) {
  const [pendingRemove, setPendingRemove] = useState(null);
  return <>
    <div className="structured-fields">
    {Object.entries(value).map(([key, fieldValue]) => {
      if (key === 'id' || key === 'aspect' || key === 'order' || /publicId$/i.test(key)) return null;
      const fieldPath = [...path, key];
      const label = humanize(key);
      if (Array.isArray(fieldValue)) {
        if (site === 'pro' && section === 'projects' && key === 'skills') {
          return <ProjectSkillsDropdown key={fieldPath.join('.')} value={fieldValue} options={skillOptions} onChange={(next) => onChange(fieldPath, next)} />;
        }
        return <ArrayField key={fieldPath.join('.')} value={fieldValue} path={fieldPath} site={site} section={section} onChange={onChange} onUpload={onUpload} categoryOptions={categoryOptions} skillOptions={skillOptions} projectCategoryOptions={projectCategoryOptions} skillGroupCategoryOptions={skillGroupCategoryOptions} />;
      }
      if (fieldValue && typeof fieldValue === 'object') {
        return <fieldset className="structured-group" key={fieldPath.join('.')}><legend>{label}</legend>
          <ObjectFields value={fieldValue} path={fieldPath} site={site} section={section} onChange={onChange} onUpload={onUpload} categoryOptions={categoryOptions} skillOptions={skillOptions} projectCategoryOptions={projectCategoryOptions} skillGroupCategoryOptions={skillGroupCategoryOptions} />
        </fieldset>;
      }
      const multiline = /bio|description|story|message/i.test(key);
      const photoPreview = isProProfilePhoto(site, section, key) && value.removePhotoBackground
        ? cloudinaryBackgroundRemovalUrl(fieldValue, 700)
        : fieldValue;
      return <label className={`structured-field ${multiline ? 'field-wide' : ''}`} key={fieldPath.join('.')}>
        <span>{label}</span>
        {typeof fieldValue === 'boolean' ? (
          <input type="checkbox" checked={fieldValue} onChange={(event) => onChange(fieldPath, event.target.checked)} />
        ) : multiline ? (
          <textarea rows={4} value={fieldValue ?? ''} onChange={(event) => onChange(fieldPath, event.target.value)} />
        ) : site === 'photo' && key === 'category' ? (
          <select value={fieldValue ?? ''} onChange={(event) => onChange(fieldPath, event.target.value)}>
            <option value="">Uncategorized</option>
            {fieldValue && !categoryOptions.includes(fieldValue) && <option value={fieldValue}>{fieldValue} (not in category list)</option>}
            {categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        ) : site === 'pro' && key === 'category' && section === 'projects' ? (
          <OptionsOrCustomField value={fieldValue} options={projectCategoryOptions} label="Project category" onChange={(next) => onChange(fieldPath, next)} />
        ) : site === 'pro' && key === 'category' && section === 'skills' ? (
          <OptionsOrCustomField value={fieldValue} options={skillGroupCategoryOptions} label="Skill group" onChange={(next) => onChange(fieldPath, next)} />
        ) : (
          <input type={isMediaField(key) || /URL|url/i.test(key) ? 'url' : 'text'} value={fieldValue ?? ''} onChange={(event) => {
            onChange(fieldPath, event.target.value);
            const idField = mediaIdField(key);
            if (idField) onChange([...fieldPath.slice(0, -1), idField], '');
          }} placeholder={/URL|url/i.test(key) ? 'https://' : ''} />
        )}
        {site === 'pro' && ['hero', 'about'].includes(section) && key === 'removePhotoBackground' && (
          <small className="field-note">New profile photo uploads enable Cloudinary AI background removal automatically. Turn this off to keep the original background. Cloudinary AI must be available on your account.</small>
        )}
        {isMediaField(key) && (
          <div className="field-upload">
            {fieldValue && /(?:src|image|thumb|poster|photoURL|bgURL|ogImage|logoURL)$/i.test(key) && (
              <img
                className="media-field-preview"
                src={photoPreview}
                alt={`${label} preview`}
                onError={isProProfilePhoto(site, section, key) && value.removePhotoBackground
                  ? (event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = fieldValue;
                    toast.error('Cloudinary background removal is unavailable. Check your account feature or turn it off.');
                  }
                  : undefined}
              />
            )}
            {fieldValue && /videoURL/i.test(key) && (
              <video className="media-field-preview" src={fieldValue} controls preload="metadata" />
            )}
            {fieldValue && (
            <button type="button" className="button button-muted media-clear-button" onClick={() => setPendingRemove({
              title: `Remove ${label}?`,
              message: 'This removes the media from this field and saves the section automatically. To delete the uploaded file and all its references from both portfolios, delete it from the media library.',
              action: () => {
                onChange(fieldPath, '');
                const idField = mediaIdField(key);
                if (idField) onChange([...fieldPath.slice(0, -1), idField], '');
              }
            })}><Trash2 size={13} />Remove from section</button>
            )}
            <DropUpload folder={uploadFolder(site, section, key)} acceptVideo={/video/i.test(key)} cropImage={section === 'about' && key === 'photoURL'} onUploaded={(media) => onUpload(fieldPath, key, media)} />
          </div>
        )}
      </label>;
    })}
    </div>
    {pendingRemove && <ConfirmDialog
      title={pendingRemove.title}
      message={pendingRemove.message}
      onCancel={() => setPendingRemove(null)}
      onConfirm={() => { pendingRemove.action(); setPendingRemove(null); }}
    />}
  </>;
}

function ProjectSkillsDropdown({ value, options, onChange }) {
  const selected = Array.isArray(value) ? value : [];
  const selectedOptions = selected
    .filter((skill) => !options.some((option) => option.value === skill))
    .map((skill) => ({ value: skill, label: `${skill} (not in skills list)` }));
  const availableOptions = [...options, ...selectedOptions];

  return (
    <fieldset className="skill-select-field">
      <legend>Project skills</legend>
      <details>
        <summary>{selected.length ? `${selected.length} selected` : 'Select skills'}<ChevronDown size={14} /></summary>
        <div className="skill-select-options">
          {availableOptions.length ? availableOptions.map((option) => (
            <label key={option.value}>
              <input
                type="checkbox"
                checked={selected.includes(option.value)}
                onChange={(event) => onChange(event.target.checked
                  ? [...selected, option.value]
                  : selected.filter((skill) => skill !== option.value))}
              />
              <span>{option.label}</span>
            </label>
          )) : <p>Add skills in Developer portfolio → Skills first.</p>}
        </div>
      </details>
    </fieldset>
  );
}

function ArrayField({
  value, path, fieldKey, site, section, onChange, onUpload,
  categoryOptions = [], skillOptions = [], projectCategoryOptions = [], skillGroupCategoryOptions = []
}) {
  const key = fieldKey || path[path.length - 1];
  const fieldTitle = section === 'categories' ? `${humanize(key)} categories` : humanize(key);
  const itemTitle = section === 'categories'
    ? 'Category'
    : site === 'pro' && section === 'skills' && key === 'items'
      ? 'Skill'
      : humanize(key).replace(/s$/, '');
  const [pendingRemove, setPendingRemove] = useState(null);
  const [expandedItemId, setExpandedItemId] = useState(null);
  const [pendingFocusIndex, setPendingFocusIndex] = useState(null);
  const arrayFieldRef = useRef(null);
  const collapsible = true;

  useEffect(() => {
    if (pendingFocusIndex === null) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const item = arrayFieldRef.current?.querySelector(`[data-array-item-index="${pendingFocusIndex}"]`);
      const field = item?.querySelector('input:not([type="checkbox"]):not([type="file"]), textarea, select');
      item?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      field?.focus({ preventScroll: true });
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
        field.setSelectionRange(field.value.length, field.value.length);
      }
      setPendingFocusIndex(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pendingFocusIndex, value.length, expandedItemId]);

  function addItem() {
    const item = section === 'categories' ? '' : emptyItem(key, site);
    onChange(path, [...value, item]);
    if (collapsible) setExpandedItemId(item.id ?? `${value.length}`);
    setPendingFocusIndex(value.length);
  }

  return <>
    <section className="array-field" ref={arrayFieldRef}>
    <div className="array-field-heading"><h3>{fieldTitle}</h3></div>
    {!value.length && <p className="array-empty">Nothing added yet.</p>}
    {value.map((item, index) => {
      const itemPath = [...path, index];
      const itemId = item?.id || item?.publicId || `${index}`;
      const expanded = !collapsible || expandedItemId === itemId;
      const summary = typeof item === 'string'
        ? item || 'New item'
        : item?.title || item?.name || item?.category || item?.alt || item?.videoURL || 'New item';
      const editableItem = site === 'pro' && section === 'projects' && item && typeof item === 'object'
        ? { ...item, skills: item.skills || [] }
        : item;
      return <article className="array-item" data-array-item-index={index} key={item?.id || item?.publicId || `${path.join('.')}-${index}`}>
        <div className="array-item-heading">
          {collapsible ? (
            <button type="button" className="array-item-toggle" aria-expanded={expanded} onClick={() => setExpandedItemId(expanded ? null : itemId)}>
              <ChevronDown size={15} /><strong>{itemTitle} {index + 1}</strong><span>{summary}</span>
            </button>
          ) : <strong>{itemTitle} {index + 1}</strong>}
          <div className="array-item-actions">
            <button type="button" className="icon-button" aria-label={`Move ${humanize(key)} ${index + 1} up`} disabled={index === 0} onClick={() => {
              const next = [...value];
              [next[index - 1], next[index]] = [next[index], next[index - 1]];
              onChange(path, next);
            }}><ArrowUp size={15} /></button>
            <button type="button" className="icon-button" aria-label={`Move ${humanize(key)} ${index + 1} down`} disabled={index === value.length - 1} onClick={() => {
              const next = [...value];
              [next[index + 1], next[index]] = [next[index], next[index + 1]];
              onChange(path, next);
            }}><ArrowDown size={15} /></button>
            <button type="button" className="icon-button danger-icon" aria-label={`Remove ${humanize(key)} ${index + 1}`} onClick={() => setPendingRemove(index)}><Trash2 size={15} /></button>
          </div>
        </div>
        {expanded && editableItem && typeof editableItem === 'object' && !Array.isArray(editableItem) ? (
          <ObjectFields value={editableItem} path={itemPath} site={site} section={section} onChange={onChange} onUpload={onUpload} categoryOptions={categoryOptions} skillOptions={skillOptions} projectCategoryOptions={projectCategoryOptions} skillGroupCategoryOptions={skillGroupCategoryOptions} />
        ) : expanded && (
          <label className="structured-field"><span>{itemTitle}</span><input value={item ?? ''} onChange={(event) => onChange(itemPath, event.target.value)} /></label>
        )}
      </article>;
    })}
        <button type="button" className="button button-muted array-add-button" onClick={addItem}><Plus size={14} />Add {itemTitle.toLowerCase()}</button>
      </section>
      {pendingRemove !== null && <ConfirmDialog
        title={`Remove ${itemTitle}?`}
        message="This permanently removes the item from the saved portfolio after you confirm. The section saves automatically."
        onCancel={() => setPendingRemove(null)}
        onConfirm={() => {
          onChange(path, value.filter((_entry, itemIndex) => itemIndex !== pendingRemove));
          setPendingRemove(null);
        }}
      />}
  </>;
}

export default function ContentEditor({ site, section, title }) {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useQuery({
    queryKey: [site],
    queryFn: () => api.get(`/api/${site}/content`, { params: { cms: '1' } }),
    staleTime: 0
  });
  const currentValue = data?.data?.content?.[section];
  const categoryOptions = site === 'photo' ? data?.data?.content?.categories?.[section] || [] : [];
  const skillOptions = site === 'pro'
    ? [...new Map((data?.data?.content?.skills || []).flatMap((group) => (group.items || [])
      .filter((skill) => skill.name)
      .map((skill) => [skill.name, { value: skill.name, label: group.category ? `${group.category} · ${skill.name}` : skill.name }]))).values()]
    : [];
  const [draft, setDraft] = useState(sectionDefaults[site][section]);
  const draftRef = useRef(draft);
  const projectCategoryOptions = site === 'pro'
    ? [...new Set((data?.data?.content?.projects || []).map((project) => project.category).filter(Boolean))]
    : [];
  const skillGroupCategoryOptions = site === 'pro'
    ? [...new Set((data?.data?.content?.skills || []).map((group) => group.category).filter(Boolean))]
    : [];
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const sectionExists = hasSectionContent(currentValue);

  useEffect(() => {
    if (isPending || isError) return;
    const initialDraft = mergeDefaults(sectionDefaults[site][section], currentValue);
    draftRef.current = initialDraft;
    setDraft(initialDraft);
  }, [isPending, isError, section, site]);

  const isDirty = JSON.stringify(draft) !== JSON.stringify(mergeDefaults(sectionDefaults[site][section], currentValue));
  const save = useMutation({
    mutationFn: (body) => api.patch(`/api/${site}/${section}`, body),
    onSuccess: (response, body) => {
      queryClient.setQueryData([site], response);
      if (JSON.stringify(draftRef.current) === JSON.stringify(body)) {
        draftRef.current = mergeDefaults(sectionDefaults[site][section], response.data.content[section]);
        setDraft(draftRef.current);
      }
    },
    onError: (error) => toast.error(error.response?.data?.error || 'Changes could not be saved.')
  });
  const flushAutoSave = useAutoSave({
    value: draft,
    isDirty,
    save: save.mutateAsync
  });
  const remove = useMutation({
    mutationFn: () => api.delete(`/api/${site}/${section}`, { data: { confirmation: 'DELETE ALL' } }),
    onSuccess: (response) => {
      setConfirmDeleteAll(false);
      draftRef.current = sectionDefaults[site][section];
      setDraft(draftRef.current);
      queryClient.setQueryData([site], response);
      toast.success(`${title} content deleted.`);
    },
    onError: (error) => toast.error(error.response?.data?.error || 'Section content could not be deleted.')
  });

  function updatePath(path, value) {
    if (!path.length) {
      draftRef.current = value;
      setDraft(value);
      return;
    }
    const next = structuredClone(draftRef.current);
    let target = next;
    for (const segment of path.slice(0, -1)) target = target[segment];
    target[path[path.length - 1]] = value;
    draftRef.current = next;
    setDraft(next);
  }

  function applyUpload(path, key, media) {
    updatePath(path, media.url);
    const publicIdField = mediaIdField(key);
    if (publicIdField) updatePath([...path.slice(0, -1), publicIdField], media.publicId);
    if (isProProfilePhoto(site, section, key)) {
      updatePath([...path.slice(0, -1), 'removePhotoBackground'], true);
    }
    toast.success('Uploaded media added to this field.');
  }

  if (isPending) return <div className="page-loading">Loading {title.toLowerCase()}…</div>;
  if (isError) return <div className="page-error">Content could not be loaded. Check the API connection.</div>;

  return (
    <div className="editor-page">
      <div className="page-heading"><div><p className="eyebrow">{site === 'pro' ? 'Developer portfolio' : 'Photography portfolio'}</p><h1>{title}</h1></div><span className="save-state">{save.isPending ? 'Saving changes…' : isDirty ? 'Changes save automatically' : 'All changes saved'}</span></div>
      <section className="panel editor-panel">
        <div className="panel-title">
          <div><h2>{sectionLabels[section] || 'Section content'}</h2><p>{site === 'pro' && section === 'resume'
            ? 'Upload your PDF here. The hero resume button opens it in the public portfolio viewer.'
            : sectionExists
              ? 'Read and edit this section. Changes save automatically as you edit.'
              : 'This section has no content yet. Add content and it will save automatically.'}</p></div>
          <button type="button" className="button button-danger" onClick={() => setConfirmDeleteAll(true)} disabled={save.isPending || remove.isPending}><Trash2 size={14} />Delete all</button>
        </div>
        <form onSubmit={(event) => { event.preventDefault(); void flushAutoSave(); }} onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) void flushAutoSave();
        }}>
          {Array.isArray(draft) ? (
            <ArrayField value={draft} path={[]} fieldKey={section} site={site} section={section} onChange={updatePath} onUpload={applyUpload} categoryOptions={categoryOptions} skillOptions={skillOptions} projectCategoryOptions={projectCategoryOptions} skillGroupCategoryOptions={skillGroupCategoryOptions} />
          ) : (
            <ObjectFields value={draft} path={[]} site={site} section={section} onChange={updatePath} onUpload={applyUpload} categoryOptions={categoryOptions} skillOptions={skillOptions} projectCategoryOptions={projectCategoryOptions} skillGroupCategoryOptions={skillGroupCategoryOptions} />
          )}
          <div className="editor-actions"><button type="submit" className="button button-primary" disabled={save.isPending || remove.isPending || !isDirty}><Save size={16} />{save.isPending ? 'Saving…' : sectionExists ? 'Save now' : 'Create section'}</button><span>Changes save automatically.</span></div>
        </form>
      </section>
      {confirmDeleteAll && <DeleteAllDialog
        title={`Permanently delete all ${title} content?`}
        message="This removes the saved content for this section from the API and live portfolio, discards unsaved edits, and leaves uploaded files in the media library. This cannot be undone."
        onCancel={() => setConfirmDeleteAll(false)}
        onConfirm={async () => {
          await flushAutoSave();
          remove.mutate();
        }}
        busy={remove.isPending}
      />}
    </div>
  );
}
