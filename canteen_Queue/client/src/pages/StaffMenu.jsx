import React, { useEffect, useMemo, useState } from 'react';
import { Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api';
import { availabilityLabel, getItemAvailability, toLocalDateTime } from '../availability';

const blank = {
  name: '', description: '', category: 'Snacks', price: '', image: '',
  preparationTime: '', ingredients: '', preparationSteps: '', foodType: 'veg',
  availabilityStatus: 'available', availabilityStart: '', availabilityEnd: '',
};
const editableStatuses = ['available', 'sold_out', 'temporarily_unavailable'];
const statusNames = {
  available: 'Available',
  sold_out: 'Sold out',
  temporarily_unavailable: 'Temporarily unavailable',
  scheduled: 'Scheduled',
};

function getFormItem(item) {
  return {
    ...blank,
    ...item,
    price: String(item.price),
    preparationTime: item.preparationTime ? String(item.preparationTime) : '',
    ingredients: Array.isArray(item.ingredients) ? item.ingredients.join('\n') : '',
    preparationSteps: Array.isArray(item.preparationSteps) ? item.preparationSteps.join('\n') : '',
    availabilityStatus: item.availabilityStatus || (item.isAvailable === false ? 'sold_out' : 'available'),
    availabilityStart: toLocalDateTime(item.availabilityStart),
    availabilityEnd: toLocalDateTime(item.availabilityEnd),
  };
}

export default function StaffMenu() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [availability, setAvailability] = useState('All');
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      setItems(await api('/menu'));
      setSelected([]);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter(item => {
      const state = getItemAvailability(item).status;
      return (!query || item.name.toLowerCase().includes(query))
        && (category === 'All' || item.category === category)
        && (availability === 'All' || state === availability);
    });
  }, [items, search, category, availability]);

  const save = async event => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const availabilityStart = form.availabilityStart ? new Date(form.availabilityStart).toISOString() : null;
      const availabilityEnd = form.availabilityEnd ? new Date(form.availabilityEnd).toISOString() : null;
      await api(editing ? `/menu/${editing}` : '/menu', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          preparationTime: form.preparationTime === '' ? null : Number(form.preparationTime),
          ingredients: form.ingredients.split(/\r?\n/).map(value => value.trim()).filter(Boolean),
          preparationSteps: form.preparationSteps.split(/\r?\n/).map(value => value.trim()).filter(Boolean),
          availabilityStart,
          availabilityEnd,
        }),
      });
      setOpen(false);
      setEditing(null);
      setForm(blank);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const edit = item => {
    setEditing(item._id);
    setForm(getFormItem(item));
    setError('');
    setOpen(true);
  };

  const remove = async id => {
    if (!confirm('Delete this menu item?')) return;
    try {
      await api(`/menu/${id}`, { method: 'DELETE' });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const setItemStatus = async (item, availabilityStatus) => {
    try {
      await api(`/menu/${item._id}`, {
        method: 'PUT',
        body: JSON.stringify({ availabilityStatus }),
      });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const bulkSetStatus = async availabilityStatus => {
    setBusy(true);
    setError('');
    try {
      await api('/menu/availability', {
        method: 'PATCH',
        body: JSON.stringify({ ids: selected, availabilityStatus }),
      });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleSelected = id => setSelected(current => (
    current.includes(id) ? current.filter(value => value !== id) : [...current, id]
  ));
  const allFilteredSelected = filtered.length > 0 && filtered.every(item => selected.includes(item._id));
  const selectFiltered = () => setSelected(current => (
    allFilteredSelected
      ? current.filter(id => !filtered.some(item => item._id === id))
      : [...new Set([...current, ...filtered.map(item => item._id)])]
  ));

  return (
    <>
      <div className="page-heading heading-actions">
        <div>
          <span className="eyebrow">YOUR MENU, YOUR RULES</span>
          <h1>Menu <em>management.</em></h1>
          <p>Manage menu details and keep item availability up to date.</p>
        </div>
        <button className="primary-btn" onClick={() => { setEditing(null); setForm(blank); setError(''); setOpen(true); }}>
          <Plus size={17} /> Add item
        </button>
      </div>

      <div className="menu-management-filters">
        <label className="search-box">
          <Search size={16} aria-hidden="true" />
          <input aria-label="Search menu items" placeholder="Search menu items" value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        <select aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)}>
          {['All', 'Snacks', 'Meals', 'Beverages', 'Desserts', 'Breakfast'].map(value => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Filter by availability" value={availability} onChange={event => setAvailability(event.target.value)}>
          <option value="All">All availability</option>
          {Object.entries(statusNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      {selected.length > 0 && (
        <div className="availability-bulk-bar">
          <span>{selected.length} selected</span>
          {editableStatuses.map(status => (
            <button type="button" key={status} disabled={busy} onClick={() => bulkSetStatus(status)}>
              Mark {statusNames[status]}
            </button>
          ))}
          <button type="button" className="bulk-clear" onClick={() => setSelected([])}>Clear</button>
        </div>
      )}
      {error && !open && <div className="error-box" role="alert">{error}</div>}

      <div className="panel table-panel">
        <table>
          <thead>
            <tr>
              <th><input type="checkbox" aria-label="Select all filtered items" checked={allFilteredSelected} onChange={selectFiltered} /></th>
              <th>ITEM</th><th>CATEGORY</th><th>PRICE</th><th>AVAILABILITY</th><th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(item => {
              const state = getItemAvailability(item);
              const sourceStatus = item.availabilityStatus || (item.isAvailable === false ? 'sold_out' : 'available');
              return (
                <tr key={item._id}>
                  <td><input type="checkbox" aria-label={`Select ${item.name}`} checked={selected.includes(item._id)} onChange={() => toggleSelected(item._id)} /></td>
                  <td><div className="table-food">{item.image ? <img src={item.image} alt="" /> : <span>🍽️</span>}<b>{item.name}</b></div></td>
                  <td>{item.category}</td>
                  <td>₹{item.price}</td>
                  <td>
                    <span className={`availability-badge ${state.status}`}><i />{availabilityLabel(state.status)}</span>
                    {sourceStatus === 'scheduled' && (
                      <small className="availability-schedule">
                        {state.available ? 'Window active' : `Starts ${new Date(item.availabilityStart).toLocaleString()}`}
                      </small>
                    )}
                    <select
                      className="availability-select"
                      aria-label={`Change availability for ${item.name}`}
                      value={sourceStatus === 'scheduled' ? 'scheduled' : sourceStatus}
                      disabled={sourceStatus === 'scheduled'}
                      onChange={event => setItemStatus(item, event.target.value)}
                    >
                      {editableStatuses.map(status => <option key={status} value={status}>{statusNames[status]}</option>)}
                      {sourceStatus === 'scheduled' && <option value="scheduled">Scheduled</option>}
                    </select>
                  </td>
                  <td>
                    <button className="icon-button" aria-label={`Edit ${item.name}`} onClick={() => edit(item)}><Edit2 size={16} /></button>
                    <button className="icon-button danger" aria-label={`Delete ${item.name}`} onClick={() => remove(item._id)}><Trash2 size={16} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!filtered.length && <div className="empty-state"><h3>No matching menu items</h3><p>Change your filters or add a new item.</p></div>}
      </div>

      {open && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={save}>
            <div className="modal-head">
              <h2>{editing ? 'Edit item' : 'Add menu item'}</h2>
              <button type="button" aria-label="Close dialog" onClick={() => setOpen(false)}>×</button>
            </div>
            <label>Item name<input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
            <label>Description<input value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} /></label>
            <div className="form-row">
              <label>Category<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{['Snacks', 'Meals', 'Beverages', 'Desserts', 'Breakfast'].map(value => <option key={value}>{value}</option>)}</select></label>
              <label>Price (₹)<input required type="number" min="0" value={form.price} onChange={event => setForm({ ...form, price: event.target.value })} /></label>
            </div>
            <label>Image URL<input value={form.image} onChange={event => setForm({ ...form, image: event.target.value })} /></label>
            <label>Food type<select value={form.foodType} onChange={event => setForm({ ...form, foodType: event.target.value })}><option value="veg">Vegetarian</option><option value="non-veg">Non-vegetarian</option></select></label>
            <label>Preparation time (minutes)<input type="number" min="0" value={form.preparationTime} onChange={event => setForm({ ...form, preparationTime: event.target.value })} /></label>
            <label>Availability<select value={form.availabilityStatus} onChange={event => setForm({ ...form, availabilityStatus: event.target.value })}>
              {Object.entries(statusNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            {form.availabilityStatus === 'scheduled' && (
              <div className="form-row">
                <label>Available from<input required type="datetime-local" value={form.availabilityStart} onChange={event => setForm({ ...form, availabilityStart: event.target.value })} /></label>
                <label>Available until<input required type="datetime-local" value={form.availabilityEnd} onChange={event => setForm({ ...form, availabilityEnd: event.target.value })} /></label>
              </div>
            )}
            <label>Ingredients (one per line)<textarea rows="3" value={form.ingredients} onChange={event => setForm({ ...form, ingredients: event.target.value })} /></label>
            <label>Preparation steps (one per line)<textarea rows="4" value={form.preparationSteps} onChange={event => setForm({ ...form, preparationSteps: event.target.value })} /></label>
            {error && <div className="error-box" role="alert">{error}</div>}
            <button className="primary-btn full" disabled={busy}>{busy ? 'Saving…' : 'Save item'}</button>
          </form>
        </div>
      )}
    </>
  );
}
