/**
 * ============================================================================
 * FILE: src/pages/ActivitiesPage.jsx
 * MODULE: Activity Management & Audit Ledger Page
 * ============================================================================
 *
 * DESCRIPTION:
 *   Allows students to log, review, search, filter, edit, and export their
 *   daily carbon emission activities. Syncs directly with the Supabase cloud
 *   PostgreSQL database and provides offline caching resilience.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - Compact SectionHeader with CSV Export & Add Activity controls
 *   - Theme-aware Cloud Database sync status bar with Refresh button
 *   - Search & category filter bar with live record/CO2 totals
 *   - Responsive .data-table displaying category, description, quantity,
 *     calculated CO2, date/cloud sync badge, and edit/delete actions
 *   - Theme-aware Add / Edit Activity modal supporting Going/Coming commute split
 * ============================================================================
 */

import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Search,
  Filter,
  Download,
  AlertCircle,
  ArrowRightLeft,
  Database,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import { useCarbon } from '../context/CarbonContext';
import SectionHeader from '../components/ui/SectionHeader';
import StatusBadge from '../components/ui/StatusBadge';

const CATEGORY_BADGE_VARIANT = {
  transport: 'blue',
  food: 'emerald',
  energy: 'amber',
  shopping: 'purple',
  waste: 'rose'
};

export default function ActivitiesPage() {
  // ============================================================================
  // HOOKS: GLOBAL CONTEXT STATE & SYNC METHODS
  // ============================================================================
  const {
    activities,
    addActivity,
    updateActivity,
    deleteActivity,
    isSyncing,
    dbConnected,
    refreshFromDb
  } = useCarbon();

  // ============================================================================
  // LOCAL COMPONENT STATE (FILTERING & SEARCH)
  // ============================================================================
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // ============================================================================
  // LOCAL COMPONENT STATE (MODALS & FORMS)
  // ============================================================================
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [goingKm, setGoingKm] = useState(8);
  const [comingKm, setComingKm] = useState(8);

  const [form, setForm] = useState({
    category: 'transport',
    subtype: 'metro',
    label: '',
    quantity: 16,
    unit: 'km',
    date: new Date().toISOString().split('T')[0],
    note: ''
  });

  // ============================================================================
  // HANDLERS: MODAL OPENING & RESET
  // ============================================================================
  const handleOpenAdd = () => {
    setEditingId(null);
    setGoingKm(8);
    setComingKm(8);
    setForm({
      category: 'transport',
      subtype: 'metro',
      label: '',
      quantity: 16,
      unit: 'km',
      date: new Date().toISOString().split('T')[0],
      note: ''
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (act) => {
    setEditingId(act.id);
    if (act.category === 'transport') {
      const half = Math.max(0.1, Number(act.quantity || 16) / 2);
      setGoingKm(half);
      setComingKm(half);
    }
    setForm({
      category: act.category,
      subtype: act.subtype,
      label: act.label,
      quantity: act.quantity,
      unit: act.unit,
      date: act.date,
      note: act.note || ''
    });
    setModalOpen(true);
  };

  // ============================================================================
  // HANDLER: CATEGORY SELECTION CHANGE (UPDATES DEFAULT UNITS & SUBTYPES)
  // ============================================================================
  const handleCategoryChange = (cat) => {
    let sub = 'metro';
    let unit = 'km';
    let qty = 16;
    if (cat === 'food') { sub = 'pure_veg'; unit = 'day'; qty = 1; }
    if (cat === 'energy') { sub = 'hostel_room'; unit = 'kWh'; qty = 15; }
    if (cat === 'shopping') { sub = 'thrift_clothes'; unit = 'item'; qty = 1; }
    if (cat === 'waste') { sub = 'kabadiwala_recycled'; unit = 'kg'; qty = 3; }

    setForm((prev) => ({
      ...prev,
      category: cat,
      subtype: sub,
      unit,
      quantity: qty
    }));
  };

  // ============================================================================
  // HANDLER: DISTANCE SPLIT CALCULATION (SUM OF GOING + COMING)
  // ============================================================================
  const handleDistanceSplitChange = (going, coming) => {
    setGoingKm(going);
    setComingKm(coming);
    setForm((prev) => ({ ...prev, quantity: Number(going) + Number(coming) }));
  };

  // ============================================================================
  // HANDLER: FORM SUBMIT (DISPATCHES CREATE OR UPDATE)
  // ============================================================================
  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingId) {
      updateActivity(editingId, form);
    } else {
      addActivity(form);
    }
    setModalOpen(false);
  };

  // ============================================================================
  // DATA FILTERING: SEARCH QUERY & CATEGORY MATCHING
  // ============================================================================
  const filteredActivities = activities.filter((act) => {
    const matchesCat = selectedCategory === 'all' || act.category === selectedCategory;
    const matchesSearch =
      act.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (act.note && act.note.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const totalFilteredEmissions = filteredActivities.reduce(
    (acc, curr) => acc + (Number(curr.co2Kg) || 0),
    0
  );

  // ============================================================================
  // UTILITY: CLIENT-SIDE CSV EXPORTER
  // ============================================================================
  const exportCSV = () => {
    const headers = ['ID,Category,Subtype,Label,Quantity,Unit,CO2_kg,Date,Note\n'];
    const rows = filteredActivities.map(
      (a) => `"${a.id}","${a.category}","${a.subtype}","${a.label}",${a.quantity},"${a.unit}",${a.co2Kg},"${a.date}","${a.note || ''}"\n`
    );
    const blob = new Blob([...headers, ...rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ecosphere_activities_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '4rem' }}>

      {/* ===================================================================== */}
      {/* UI SECTION 1: HEADER & ACTION CONTROLS                                */}
      {/* ===================================================================== */}
      <SectionHeader
        compact
        eyebrow="College Ledger"
        title="Activity Management"
        subtitle="Log and audit commute trips (going & coming), hostel mess thalis, and recycling entries."
        actions={
          <>
            <button type="button" onClick={exportCSV} className="btn-secondary">
              <Download size={15} />
              <span>Export CSV</span>
            </button>
            <button type="button" onClick={handleOpenAdd} className="btn-primary">
              <Plus size={16} />
              <span>Add Activity</span>
            </button>
          </>
        }
      />

      {/* ===================================================================== */}
      {/* UI SECTION 2: CLOUD DATABASE SYNC STATUS BANNER                       */}
      {/* ===================================================================== */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          padding: '0.7rem 1rem',
          marginBottom: '1.25rem',
          borderRadius: 'var(--radius-md)',
          backgroundColor: dbConnected ? 'var(--accent-soft)' : 'var(--bg-surface)',
          border: `1px solid ${dbConnected ? 'var(--accent-primary)' : 'var(--border-color)'}`
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', fontSize: '0.84rem', color: dbConnected ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: 500 }}>
          <Database size={16} />
          <span>
            {dbConnected
              ? 'Cloud Sync Active — Activities are securely saved to PostgreSQL on Supabase.'
              : 'Local Mode — Sign in to synchronize activities with Supabase Cloud.'}
          </span>
        </div>
        <button
          type="button"
          onClick={refreshFromDb}
          disabled={isSyncing}
          className="btn-soft"
          style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
        >
          <RefreshCw size={13} />
          <span>{isSyncing ? 'Syncing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 3: SEARCH BAR AND CATEGORY FILTER CONTROLS                 */}
      {/* ===================================================================== */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '0.875rem',
            alignItems: 'center'
          }}
        >
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search metro trips, mess meals, notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{ paddingLeft: '2.4rem' }}
            />
            <Search
              size={15}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={15} color="var(--text-secondary)" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="form-select"
            >
              <option value="all">All Categories</option>
              <option value="transport">Transportation / Commute</option>
              <option value="food">Hostel Mess & Food</option>
              <option value="energy">Electricity (CEA)</option>
              <option value="shopping">Clothing & Notes</option>
              <option value="waste">Kabadiwala & Waste</option>
            </select>
          </div>

          <div style={{ textAlign: 'right', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filteredActivities.length}</strong> records •{' '}
            <strong className="tabular-nums" style={{ color: 'var(--accent-primary)' }}>
              {totalFilteredEmissions.toFixed(2)} kg CO₂
            </strong>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 4: ACTIVITIES DATA TABLE                                   */}
      {/* ===================================================================== */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Description</th>
                <th>Quantity</th>
                <th>Calculated CO₂</th>
                <th>Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredActivities.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    <AlertCircle size={30} style={{ margin: '0 auto 0.5rem auto', color: 'var(--text-muted)' }} />
                    <p style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                      No activities found
                    </p>
                    <p style={{ fontSize: '0.8125rem' }}>
                      Try clearing your search filter or add a new carbon activity record.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredActivities.map((act) => (
                  <tr key={act.id}>
                    <td>
                      <StatusBadge variant={CATEGORY_BADGE_VARIANT[act.category] || 'neutral'}>
                        {act.category}
                      </StatusBadge>
                    </td>

                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{act.label}</div>
                      {act.note && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {act.note}
                        </div>
                      )}
                    </td>

                    <td className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      {act.quantity} {act.unit}
                    </td>

                    <td>
                      <span
                        className="tabular-nums"
                        style={{
                          fontWeight: 700,
                          color: Number(act.co2Kg) === 0 ? 'var(--accent-primary)' : 'var(--text-primary)'
                        }}
                      >
                        {act.co2Kg} kg
                      </span>
                    </td>

                    <td style={{ color: 'var(--text-secondary)' }}>
                      <div>{act.date}</div>
                      {typeof act.id === 'string' && (act.id.length > 25 || act.isCloudSynced) ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.7rem', color: 'var(--accent-primary)', marginTop: '2px', fontWeight: 600 }}>
                          <CheckCircle2 size={11} /> Cloud Synced
                        </div>
                      ) : null}
                    </td>

                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.375rem' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(act)}
                          className="icon-btn"
                          title="Edit activity"
                          aria-label="Edit activity"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete "${act.label}"?`)) {
                              deleteActivity(act.id);
                            }
                          }}
                          className="icon-btn"
                          style={{ color: '#ef4444' }}
                          title="Delete activity"
                          aria-label="Delete activity"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 5: ADD / EDIT ACTIVITY MODAL DIALOG                        */}
      {/* ===================================================================== */}
      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={editingId ? 'Edit Activity Record' : 'Record New Carbon Activity'}>
          <div className="card" style={{ maxWidth: '520px', width: '100%', padding: '1.75rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
              {editingId ? 'Edit Activity Record' : 'Record New Carbon Activity'}
            </h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Calculated using India GHG Program 2015 & CEA factors
            </p>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="form-select"
                >
                  <option value="transport">Transportation / Travel</option>
                  <option value="food">Hostel Mess & Canteen</option>
                  <option value="energy">Hostel / PG Electricity</option>
                  <option value="shopping">Clothing & Notes</option>
                  <option value="waste">Kabadiwala & Recycling</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Mode / Type</label>
                <select
                  value={form.subtype}
                  onChange={(e) => setForm({ ...form, subtype: e.target.value })}
                  className="form-select"
                >
                  {form.category === 'transport' && (
                    <>
                      <option value="metro">Namma Metro (0.0125 kg/pax-km)</option>
                      <option value="bus_city">BMTC City Bus (0.0152 kg/pax-km)</option>
                      <option value="ev_scooter">Electric Scooter - Ather/Ola (0.012 kg/km)</option>
                      <option value="scooter_petrol">Petrol Scooter - Activa/Jupiter (0.0368 kg/km)</option>
                      <option value="bike_100cc">Bike - Splendor/Platina (0.0358 kg/km)</option>
                      <option value="bike_150cc">Bike - Pulsar/Apache 150cc (0.0458 kg/km)</option>
                      <option value="bike_bullet">Bike - Royal Enfield 350cc (0.0597 kg/km)</option>
                      <option value="auto_cng">Auto Rickshaw CNG (0.1077 kg/km)</option>
                      <option value="auto_petrol">Auto Rickshaw Petrol (0.1135 kg/km)</option>
                      <option value="car_cab_shared">Shared Uber/Ola Cab (0.065 kg/pax-km)</option>
                      <option value="car_hatchback_petrol">Hatchback Petrol - Swift/i10 (0.127 kg/km)</option>
                      <option value="car_sedan_petrol">Sedan Petrol - Dzire/City (0.153 kg/km)</option>
                      <option value="bicycle">Bicycle / Walking (0.00 kg/km)</option>
                    </>
                  )}
                  {form.category === 'food' && (
                    <>
                      <option value="pure_veg">Indian Vegetarian Mess Thali (1.7 kg/day)</option>
                      <option value="jain_veg">Jain Vegetarian Day (1.5 kg/day)</option>
                      <option value="vegan_indian">100% Plant-Based Vegan Day (1.25 kg/day)</option>
                      <option value="occasional_nonveg">Eggitarian / Occasional Chicken Day (2.8 kg/day)</option>
                      <option value="regular_nonveg">Regular Non-Vegetarian Day (4.6 kg/day)</option>
                    </>
                  )}
                  {form.category === 'energy' && (
                    <>
                      <option value="hostel_room">College Hostel Room (0.708 kg/kWh)</option>
                      <option value="hostel_ac_room">Hostel AC Room (0.708 kg/kWh)</option>
                      <option value="pg_sharing">PG Room Shared (0.708 kg/kWh)</option>
                      <option value="rooftop_solar">Campus Solar (0.045 kg/kWh)</option>
                    </>
                  )}
                  {form.category === 'shopping' && (
                    <>
                      <option value="thrift_clothes">Thrifted / Secondhand Clothes (0.8 kg/item)</option>
                      <option value="clothing_desi">New Kurta / Cotton Shirt (7.5 kg/item)</option>
                      <option value="books_photocopy">Notes & Standard Textbooks (1.0 kg/bundle)</option>
                      <option value="electronics">Mobile / Electronics Accessory (68.0 kg/item)</option>
                    </>
                  )}
                  {form.category === 'waste' && (
                    <>
                      <option value="kabadiwala_recycled">Sorted to Kabadiwala (0.05 kg/kg)</option>
                      <option value="hostel_compost">Mess Wet Waste Composted (0.035 kg/kg)</option>
                      <option value="municipal_dump">Municipal Landfill Dump (0.60 kg/kg)</option>
                    </>
                  )}
                </select>
              </div>

              {form.category === 'transport' && (
                <div
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    padding: '0.875rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    marginBottom: '1rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.625rem' }}>
                    <ArrowRightLeft size={14} color="var(--accent-primary)" /> Commute Distance (Going & Coming)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                        Going (km):
                      </label>
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={goingKm}
                        onChange={(e) => handleDistanceSplitChange(e.target.value, comingKm)}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                        Coming (km):
                      </label>
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={comingKm}
                        onChange={(e) => handleDistanceSplitChange(goingKm, e.target.value)}
                        className="form-input"
                      />
                    </div>
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700, marginTop: '0.5rem', textAlign: 'right' }}>
                    Round-Trip Total: {form.quantity} km
                  </div>
                </div>
              )}

              {form.category !== 'transport' && (
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Quantity</label>
                    <input
                      type="number"
                      min="0.1"
                      step="any"
                      required
                      value={form.quantity}
                      onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <input
                      type="text"
                      disabled
                      value={form.unit}
                      className="form-input"
                      style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Description / Route</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Namma Metro from National College to Indiranagar"
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="form-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingId ? 'Update Activity' : 'Save Activity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
