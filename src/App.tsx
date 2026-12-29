import { useEffect, useMemo, useState } from "react";
import { createListingDraft, getImprovementIdeas } from "./listingText";
import { createEmptyItem, type ComparableListing, type JewelryItem, type JewelryType } from "./model";
import { assessPrice } from "./pricing";
import { providerSetup } from "./providers";
import { loadItems, saveItem } from "./storage";

function formatPrice(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function statusLabel(status: JewelryItem["status"]): string {
  return status === "listed" ? "Listed" : status === "sold" ? "Sold" : "Draft";
}

export default function App() {
  const [items, setItems] = useState<JewelryItem[]>([]);
  const [activeItem, setActiveItem] = useState<JewelryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");

  useEffect(() => {
    loadItems()
      .then((loadedItems) => {
        const sortedItems = loadedItems.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        setItems(sortedItems);
        if (sortedItems.length > 0) setActiveItem(sortedItems[0]);
      })
      .catch((error: unknown) => {
        setStorageError(error instanceof Error ? error.message : "Could not load local inventory.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeItem?.originalPhoto) {
      setPhotoUrl("");
      return;
    }

    const url = URL.createObjectURL(activeItem.originalPhoto);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [activeItem?.originalPhoto]);

  const assessment = useMemo(
    () => assessPrice(activeItem?.comparables ?? [], activeItem?.currency ?? "EUR"),
    [activeItem?.comparables, activeItem?.currency],
  );
  const improvementIdeas = useMemo(
    () => (activeItem ? getImprovementIdeas(activeItem) : []),
    [activeItem],
  );

  function updateActive<K extends keyof JewelryItem>(key: K, value: JewelryItem[K]) {
    setActiveItem((current) => (current ? { ...current, [key]: value } : current));
    setIsDirty(true);
    setSaveMessage("");
  }

  function confirmDiscardChanges(): boolean {
    return !isDirty || window.confirm("Discard your unsaved changes to this piece?");
  }

  function startNewItem(type: JewelryType) {
    if (!confirmDiscardChanges()) return;
    setActiveItem(createEmptyItem(type));
    setIsDirty(false);
    setSaveMessage("");
    setStorageError("");
  }

  async function saveActiveItem() {
    if (!activeItem) return;
    const itemToSave: JewelryItem = {
      ...activeItem,
      title: activeItem.title.trim() || `Untitled ${activeItem.type}`,
      updatedAt: new Date().toISOString(),
    };
    setSaving(true);
    setStorageError("");
    setSaveMessage("");
    try {
      await saveItem(itemToSave);
      setItems((current) =>
        [itemToSave, ...current.filter((item) => item.id !== itemToSave.id)].sort(
          (a, b) => b.updatedAt.localeCompare(a.updatedAt),
        ),
      );
      setActiveItem(itemToSave);
      setIsDirty(false);
      setSaveMessage("Saved on this device");
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Could not save this item locally.");
    } finally {
      setSaving(false);
    }
  }

  function addComparable() {
    if (!activeItem) return;
    const entry: ComparableListing = {
      id: crypto.randomUUID(),
      title: "",
      price: 0,
      currency: activeItem.currency,
      sourceUrl: "",
      observedAt: new Date().toISOString().slice(0, 10),
    };
    updateActive("comparables", [...activeItem.comparables, entry]);
  }

  function updateComparable(index: number, changes: Partial<ComparableListing>) {
    if (!activeItem) return;
    updateActive(
      "comparables",
      activeItem.comparables.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, ...changes } : entry,
      ),
    );
  }

  function removeComparable(index: number) {
    if (!activeItem) return;
    updateActive(
      "comparables",
      activeItem.comparables.filter((_, entryIndex) => entryIndex !== index),
    );
  }

  function useSuggestedPrice() {
    if (assessment.suggestedPrice === null) return;
    updateActive("askingPrice", assessment.suggestedPrice);
  }

  const isNewItem = activeItem !== null && !items.some((item) => item.id === activeItem.id);

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Glimmer home">
          <span className="brand-mark" aria-hidden="true">g</span>
          <span>glimmer<span className="brand-period">.</span></span>
        </a>
        <div className="topbar-right">
          <span className="local-badge"><span aria-hidden="true">●</span> Private &amp; local</span>
          <span className="avatar" aria-label="Single-user workspace">J</span>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="workspace-label">YOUR STUDIO</div>
          <button className="nav-item active" type="button">
            <span className="nav-icon" aria-hidden="true">▦</span> Inventory
            <span className="nav-count">{items.length}</span>
          </button>
          <div className="sidebar-divider" />
          <div className="sidebar-heading-row">
            <span className="workspace-label">JEWELRY</span>
            <span className="tiny-count">{items.length}</span>
          </div>
          <div className="inventory-nav">
            {items.map((item) => (
              <button
                className={`inventory-link${activeItem?.id === item.id ? " selected" : ""}`}
                key={item.id}
                onClick={() => {
                  if (activeItem?.id === item.id || !confirmDiscardChanges()) return;
                  setActiveItem(item);
                  setIsDirty(false);
                  setStorageError("");
                  setSaveMessage("");
                }}
                type="button"
              >
                <span className="item-mini-icon" aria-hidden="true">{item.type === "ring" ? "◌" : "⌁"}</span>
                <span className="inventory-link-copy">
                  <span className="inventory-link-title">{item.title || `Untitled ${item.type}`}</span>
                  <span className="inventory-link-sub">{statusLabel(item.status)}</span>
                </span>
                {item.status === "sold" && <span className="sold-dot" aria-label="Sold" />}
              </button>
            ))}
            {items.length === 0 && !loading && <p className="sidebar-empty">Your pieces will live here.</p>}
          </div>
          <div className="sidebar-bottom">
            <span className="storage-dot" />
            Stored only in this browser
          </div>
        </aside>

        <main className="main-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">LISTING WORKSPACE</div>
              <h1>Make every piece <em>shine.</em></h1>
              <p className="page-intro">Prepare thoughtful listings, with your jewelry details always in your hands.</p>
            </div>
            <div className="new-actions">
              <button className="button button-secondary" onClick={() => startNewItem("ring")} type="button">
                <span aria-hidden="true">＋</span> New ring
              </button>
              <button className="button button-primary" onClick={() => startNewItem("chain")} type="button">
                <span aria-hidden="true">＋</span> New chain
              </button>
            </div>
          </div>

          {storageError && <div className="notice notice-error" role="alert">{storageError}</div>}

          {loading ? (
            <div className="loading-panel" role="status">Opening your private jewelry studio…</div>
          ) : !activeItem ? (
            <section className="welcome-card">
              <div className="welcome-art" aria-hidden="true">
                <span className="welcome-spark spark-one">✦</span>
                <span className="welcome-ring"><span className="ring-stone" /></span>
                <span className="welcome-spark spark-two">✧</span>
              </div>
              <div className="welcome-copy">
                <span className="eyebrow">A LITTLE MORE POLISHED</span>
                <h2>Your next lovely listing starts here.</h2>
                <p>Add a ring or chain to keep its original photo, details, pricing notes, and listing draft together.</p>
                <button className="button button-primary" onClick={() => startNewItem("ring")} type="button">Add your first piece <span aria-hidden="true">→</span></button>
              </div>
              <div className="welcome-footnote"><span>✦</span> Nothing is uploaded or posted automatically.</div>
            </section>
          ) : (
            <>
              <div className="workspace-toolbar">
                <div className="breadcrumb"><span>Inventory</span><span className="crumb-slash">/</span><strong>{activeItem.title || `New ${activeItem.type}`}</strong></div>
                <div className="toolbar-actions">
                  {saveMessage && <span className="saved-message" role="status"><span>✓</span> {saveMessage}</span>}
                  <button className="button button-primary save-button" disabled={saving} onClick={saveActiveItem} type="button">
                    {saving ? "Saving…" : isNewItem ? "Save piece" : "Save changes"}
                  </button>
                </div>
              </div>

              <div className="editor-grid">
                <div className="editor-main">
                  <section className="card product-card">
                    <div className="section-heading">
                      <div>
                        <span className="step-number">01</span>
                        <h2>Meet the piece</h2>
                        <p>The real details make the best listing.</p>
                      </div>
                      <label className="status-select-label">
                        <span className="sr-only">Listing status</span>
                        <select
                          aria-label="Listing status"
                          className={`status-select status-${activeItem.status}`}
                          onChange={(event) => updateActive("status", event.currentTarget.value as JewelryItem["status"])}
                          value={activeItem.status}
                        >
                          <option value="draft">Draft</option>
                          <option value="listed">Listed</option>
                          <option value="sold">Sold</option>
                        </select>
                      </label>
                    </div>
                    <div className="product-form">
                      <div className="field field-full">
                        <label htmlFor="item-title">Listing name</label>
                        <input id="item-title" maxLength={100} onChange={(event) => updateActive("title", event.currentTarget.value)} placeholder="e.g. Petite silver signet ring" value={activeItem.title} />
                      </div>
                      <div className="field">
                        <label htmlFor="item-type">Piece type</label>
                        <select id="item-type" onChange={(event) => updateActive("type", event.currentTarget.value as JewelryType)} value={activeItem.type}>
                          <option value="ring">Ring</option>
                          <option value="chain">Chain</option>
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor="item-material">Material <span className="optional">if known</span></label>
                        <input id="item-material" onChange={(event) => updateActive("material", event.currentTarget.value)} placeholder="Only what you can verify" value={activeItem.material} />
                      </div>
                      <div className="field">
                        <label htmlFor="item-size">{activeItem.type === "ring" ? "Ring size" : "Chain length"} <span className="optional">if known</span></label>
                        <input id="item-size" onChange={(event) => updateActive("size", event.currentTarget.value)} placeholder={activeItem.type === "ring" ? "e.g. EU 54" : "e.g. 45 cm"} value={activeItem.size} />
                      </div>
                      <div className="field">
                        <label htmlFor="item-color">Color <span className="optional">optional</span></label>
                        <input id="item-color" onChange={(event) => updateActive("color", event.currentTarget.value)} placeholder="e.g. silver tone" value={activeItem.color} />
                      </div>
                      <div className="field field-full">
                        <label htmlFor="item-condition">Condition <span className="optional">describe what you see</span></label>
                        <input id="item-condition" onChange={(event) => updateActive("condition", event.currentTarget.value)} placeholder="e.g. Light surface marks, shown in photos" value={activeItem.condition} />
                      </div>
                      <div className="field field-full">
                        <label htmlFor="item-notes">Other details <span className="optional">optional</span></label>
                        <textarea id="item-notes" onChange={(event) => updateActive("notes", event.currentTarget.value)} placeholder="Clasp type, weight, how it fits — anything you can confirm." rows={3} value={activeItem.notes} />
                      </div>
                    </div>
                  </section>

                  <section className="card photo-card">
                    <div className="section-heading compact-heading">
                      <div>
                        <span className="step-number">02</span>
                        <h2>Original photo</h2>
                        <p>Your actual piece, kept untouched and on this device.</p>
                      </div>
                    </div>
                    <div className={`photo-drop${photoUrl ? " has-photo" : ""}`}>
                      {photoUrl ? (
                        <>
                          <img alt={`Original photo of ${activeItem.title || activeItem.type}`} className="original-photo" src={photoUrl} />
                          <div className="photo-caption"><span className="original-badge">ORIGINAL</span><span>Stored privately in this browser</span></div>
                        </>
                      ) : (
                        <label className="upload-prompt">
                          <span className="upload-icon" aria-hidden="true">↑</span>
                          <span className="upload-title">Choose a photo of your piece</span>
                          <span className="upload-subtitle">Image files stay in this browser</span>
                          <input
                            accept="image/*"
                            aria-label="Choose original jewelry photo"
                            className="sr-only"
                            onChange={(event) => {
                              const file = event.currentTarget.files?.[0];
                              if (file) updateActive("originalPhoto", file);
                              event.currentTarget.value = "";
                            }}
                            type="file"
                          />
                        </label>
                      )}
                    </div>
                    {photoUrl && (
                      <label className="replace-photo">
                        Replace original photo
                        <input
                          accept="image/*"
                          aria-label="Replace original jewelry photo"
                          className="sr-only"
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            if (file) updateActive("originalPhoto", file);
                            event.currentTarget.value = "";
                          }}
                          type="file"
                        />
                      </label>
                    )}
                    <div className="provider-note">
                      <span className="provider-spark" aria-hidden="true">✦</span>
                      <div><strong>AI presentation studio</strong><span>{providerSetup.image.message}</span></div>
                      <span className="coming-soon">NOT SET UP</span>
                    </div>
                  </section>

                  <section className="card listing-card">
                    <div className="section-heading">
                      <div>
                        <span className="step-number">03</span>
                        <h2>Listing draft</h2>
                        <p>Start from your details, then make it sound like you.</p>
                      </div>
                      <button className="text-button" onClick={() => updateActive("listingText", createListingDraft(activeItem))} type="button">Build from details <span aria-hidden="true">↗</span></button>
                    </div>
                    <div className="field">
                      <label className="sr-only" htmlFor="listing-text">Editable listing text</label>
                      <textarea className="listing-textarea" id="listing-text" onChange={(event) => updateActive("listingText", event.currentTarget.value)} placeholder="Your listing description will appear here. Build it from the details you entered, or write your own." rows={6} value={activeItem.listingText} />
                      <span className="character-count">{activeItem.listingText.length} characters · editable anytime</span>
                    </div>
                    <div className="safe-copy-note"><span aria-hidden="true">✦</span> Only the details you entered are used. Review every claim before publishing.</div>
                  </section>
                </div>

                <aside className="editor-aside">
                  <section className="card pricing-card">
                    <div className="aside-eyebrow"><span className="aside-icon" aria-hidden="true">↗</span> PRICE NOTES</div>
                    <h2>Price with context.</h2>
                    <p className="aside-description">Use your own comparable listings to build a transparent estimate.</p>
                    <div className="price-input-row">
                      <div className="field">
                        <label htmlFor="asking-price">Your asking price</label>
                        <div className="price-control">
                          <input
                            id="asking-price"
                            min="0"
                            onChange={(event) => updateActive("askingPrice", event.currentTarget.value ? Number(event.currentTarget.value) : null)}
                            placeholder="—"
                            step="0.01"
                            type="number"
                            value={activeItem.askingPrice ?? ""}
                          />
                          <select aria-label="Currency" onChange={(event) => updateActive("currency", event.currentTarget.value)} value={activeItem.currency}>
                            <option value="EUR">EUR</option><option value="GBP">GBP</option><option value="USD">USD</option>
                          </select>
                        </div>
                      </div>
                    </div>
                    <div className="suggestion-box">
                      <div className="suggestion-topline"><span>Suggested from your evidence</span><span className="manual-tag">MANUAL</span></div>
                      {assessment.suggestedPrice === null ? (
                        <div className="suggestion-empty">
                          <span className="suggestion-dash">—</span>
                          <span>{assessment.comparableCount === 1 ? "Add one more comparison for a suggestion." : "Add at least 2 comparisons to estimate."}</span>
                        </div>
                      ) : (
                        <>
                          <div className="suggestion-price">{formatPrice(assessment.suggestedPrice, activeItem.currency)}</div>
                          <div className="suggestion-range">{formatPrice(assessment.low!, activeItem.currency)} – {formatPrice(assessment.high!, activeItem.currency)} observed</div>
                          <button className="apply-price" onClick={useSuggestedPrice} type="button">Use as asking price <span aria-hidden="true">→</span></button>
                        </>
                      )}
                    </div>
                    <div className="evidence-heading"><strong>Comparable listings</strong><span>{assessment.comparableCount} in {activeItem.currency}</span></div>
                    <div className="comparables-list">
                      {activeItem.comparables.map((entry, index) => (
                        <div className="comparable-entry" key={entry.id}>
                          <div className="comparable-fields">
                            <input aria-label={`Comparable ${index + 1} title`} onChange={(event) => updateComparable(index, { title: event.currentTarget.value })} placeholder="Listing title / notes" value={entry.title} />
                            <div className="comparable-meta">
                              <label className="comparable-price">
                                <span className="sr-only">Price currency for comparable {index + 1}</span>
                                <select aria-label={`Comparable ${index + 1} currency`} onChange={(event) => updateComparable(index, { currency: event.currentTarget.value })} value={entry.currency}>
                                  <option value="EUR">EUR</option><option value="GBP">GBP</option><option value="USD">USD</option>
                                </select>
                              </label>
                              <label className="comparable-price">
                                <span className="sr-only">Comparable {index + 1} price</span>
                                <input aria-label={`Comparable ${index + 1} price in ${entry.currency}`} min="0" onChange={(event) => updateComparable(index, { price: event.currentTarget.value ? Number(event.currentTarget.value) : 0 })} placeholder="0.00" step="0.01" type="number" value={entry.price > 0 ? entry.price : ""} />
                              </label>
                              <input aria-label={`Comparable ${index + 1} source URL`} onChange={(event) => updateComparable(index, { sourceUrl: event.currentTarget.value })} placeholder="Source URL (optional)" type="url" value={entry.sourceUrl} />
                              <input aria-label={`Comparable ${index + 1} observed date`} onChange={(event) => updateComparable(index, { observedAt: event.currentTarget.value })} type="date" value={entry.observedAt} />
                              <button aria-label={`Remove comparable ${index + 1}`} className="remove-comparable" onClick={() => removeComparable(index)} type="button">×</button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button className="add-comparable" onClick={addComparable} type="button"><span aria-hidden="true">＋</span> Add a comparable</button>
                    <p className="pricing-footnote">{providerSetup.market.message} Only labeled prices in {activeItem.currency} are included; other currencies are never converted automatically.</p>
                  </section>

                  <section className="card ideas-card">
                    <div className="ideas-heading"><span className="ideas-icon" aria-hidden="true">✧</span><div><span className="aside-eyebrow">LITTLE IMPROVEMENTS</span><h2>Help it find its person.</h2></div></div>
                    {improvementIdeas.length > 0 ? (
                      <ul className="ideas-list">{improvementIdeas.map((idea) => <li key={idea}><span aria-hidden="true">↗</span>{idea}</li>)}</ul>
                    ) : (
                      <p className="ideas-complete">Lovely — you’ve added the essentials you know. A clear close-up and a second photo can help buyers see the details.</p>
                    )}
                    <div className="ideas-disclaimer">Ideas are prompts, not product claims. Keep only what’s true for your piece.</div>
                  </section>
                </aside>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
