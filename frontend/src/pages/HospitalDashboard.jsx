
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5000/api';

function HospitalDashboard() {
    const navigate = useNavigate();

    const [dashboard, setDashboard] = useState(null);
    const [inventory, setInventory] = useState([]);
    const [requests, setRequests] = useState([]);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [bloodGroup, setBloodGroup] = useState('A+');
    const [units, setUnits] = useState('');
    const [saving, setSaving] = useState(false);
    const [actionMessage, setActionMessage] = useState('');

    const token = localStorage.getItem('token');

    const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
    };

    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }

        loadDashboard();
    }, []);

    const loadDashboard = async () => {
        try {
            setLoading(true);
            setError('');

            const [dashboardRes, inventoryRes, requestsRes, profileRes] =
                await Promise.all([
                    fetch(`${API}/hospitals/my-dashboard`, { headers }),
                    fetch(`${API}/hospitals/my-inventory`, { headers }),
                    fetch(`${API}/hospitals/my-requests`, { headers }),
                    fetch(`${API}/hospitals/my-profile`, { headers })
                ]);

            const results = await Promise.all([
                dashboardRes.json(),
                inventoryRes.json(),
                requestsRes.json(),
                profileRes.json()
            ]);

            if (
                !dashboardRes.ok ||
                !inventoryRes.ok ||
                !requestsRes.ok ||
                !profileRes.ok
            ) {
                throw new Error(
                    results.find(item => !item.success)?.message ||
                    'Unable to load hospital dashboard.'
                );
            }

            setDashboard(results[0]);
            setInventory(results[1].inventory || []);
            setRequests(results[2].requests || []);
            setProfile(results[3].hospital || null);

        } catch (err) {
            console.error('Hospital Dashboard Error:', err);

            if (err instanceof TypeError) {
                setError(
                    'Unable to connect to the server. Please make sure the backend server is running.'
                );
            } else {
                setError(err.message || 'Something went wrong. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    const openAddForm = () => {
        setEditingId(null);
        setBloodGroup('A+');
        setUnits('');
        setActionMessage('');
        setShowForm(true);
    };

    const openEditForm = (item) => {
        setEditingId(item.id);
        setBloodGroup(item.blood_group);
        setUnits(String(item.units));
        setActionMessage('');
        setShowForm(true);
    };

    const saveInventory = async (e) => {
        e.preventDefault();

        const stockUnits = Number(units);

        if (units.trim() === '' || !Number.isInteger(stockUnits) || stockUnits < 0) {
            setActionMessage('Please enter a valid number of units.');
            return;
        }

        try {
            setSaving(true);
            setActionMessage('');

            const url = editingId
                ? `${API}/inventory/hospital/${editingId}`
                : `${API}/inventory/hospital/add`;

            const method = editingId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers,
                body: JSON.stringify({
                    blood_group: bloodGroup,
                    units: stockUnits
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to save inventory.');
            }

            setShowForm(false);
            setEditingId(null);
            setUnits('');
            setActionMessage(data.message || 'Inventory saved successfully.');

            await loadDashboard();

        } catch (err) {
            setActionMessage(err.message);
        } finally {
            setSaving(false);
        }
    };

    const deleteInventory = async (id) => {
        const confirmed = window.confirm(
            'Are you sure you want to delete this inventory record?'
        );

        if (!confirmed) return;

        try {
            setActionMessage('');

            const response = await fetch(
                `${API}/inventory/hospital/${id}`,
                {
                    method: 'DELETE',
                    headers
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete inventory.');
            }

            setActionMessage(data.message || 'Inventory deleted successfully.');

            await loadDashboard();

        } catch (err) {
            setActionMessage(err.message);
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    if (loading) {
        return <div style={styles.center}>Loading Hospital Dashboard...</div>;
    }

    if (error) {
        return (
            <div style={styles.center}>
                <h3>{error}</h3>
                <button style={styles.button} onClick={loadDashboard}>
                    Try Again
                </button>
                <button style={styles.secondaryButton} onClick={logout}>
                    Logout
                </button>
            </div>
        );
    }

    const stats = dashboard?.stats || {};

    const cards = [
        {
            title: 'Total Blood Units',
            value: stats.total_blood_units || 0,
            icon: '🩸',
            color: '#fee2e2'
        },
        {
            title: 'Total Requests',
            value: stats.total_requests || 0,
            icon: '📋',
            color: '#dbeafe'
        },
        {
            title: 'Pending Requests',
            value: stats.pending_requests || 0,
            icon: '⏳',
            color: '#fef3c7'
        },
        {
            title: 'Approved Requests',
            value: stats.approved_requests || 0,
            icon: '✅',
            color: '#dcfce7'
        },
        {
            title: 'Rejected Requests',
            value: stats.rejected_requests || 0,
            icon: '❌',
            color: '#f3e8ff'
        }
    ];

    return (
        <div style={styles.page}>
            <header style={styles.header}>
                <div>
                    <h1 style={styles.logo}>🩸 LifeDrop</h1>
                    <p style={styles.subtitle}>Hospital Management Panel</p>
                </div>

                <button style={styles.logout} onClick={logout}>
                    Logout
                </button>
            </header>

            <main style={styles.main}>
                <section style={styles.welcome}>
                    <div>
                        <h2>
                            Welcome, {profile?.hospital_name || 'Hospital'}
                        </h2>
                        <p>Manage your blood inventory and blood requests.</p>
                    </div>

                    <span style={{
                        ...styles.status,
                        background: Number(profile?.verified) === 1
                            ? '#dcfce7'
                            : '#fee2e2',
                        color: Number(profile?.verified) === 1
                            ? '#166534'
                            : '#991b1b'
                    }}>
                        {Number(profile?.verified) === 1
                            ? 'Verified Hospital'
                            : 'Not Verified'}
                    </span>
                </section>

                <h2 style={styles.sectionTitle}>Dashboard Overview</h2>

                <section style={styles.cards}>
                    {cards.map((card, index) => (
                        <div style={styles.card} key={index}>
                            <div style={{
                                ...styles.icon,
                                background: card.color
                            }}>
                                {card.icon}
                            </div>
                            <h3>{card.value}</h3>
                            <p>{card.title}</p>
                        </div>
                    ))}
                </section>

                <section style={styles.panel}>
                    <div style={styles.panelHeader}>
                        <h2>My Blood Inventory</h2>

                        <div style={styles.inventoryActions}>
                            <span>{inventory.length} blood groups</span>

                            <button style={styles.addButton} onClick={openAddForm}>
                                + Add Blood Stock
                            </button>
                        </div>
                    </div>

                    {actionMessage && (
                        <p style={styles.message}>{actionMessage}</p>
                    )}

                    {showForm && (
                        <form style={styles.form} onSubmit={saveInventory}>
                            <h3>
                                {editingId ? 'Edit Blood Stock' : 'Add Blood Stock'}
                            </h3>

                            <label style={styles.label}>Blood Group</label>

                            <select
                                style={styles.input}
                                value={bloodGroup}
                                onChange={(e) => setBloodGroup(e.target.value)}
                            >
                                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => (
                                    <option key={group} value={group}>
                                        {group}
                                    </option>
                                ))}
                            </select>

                            <label style={styles.label}>Available Units</label>

                            <input
                                type="number"
                                min="0"
                                step="1"
                                required
                                style={styles.input}
                                placeholder="Enter available units"
                                value={units}
                                onChange={(e) => setUnits(e.target.value)}
                            />

                            <div style={styles.formActions}>
                                <button
                                    type="submit"
                                    style={styles.addButton}
                                    disabled={saving}
                                >
                                    {saving ? 'Saving...' : 'Save Inventory'}
                                </button>

                                <button
                                    type="button"
                                    style={styles.cancelButton}
                                    onClick={() => setShowForm(false)}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}

                    {inventory.length === 0 ? (
                        <p style={styles.empty}>No inventory records found.</p>
                    ) : (
                        <div style={styles.tableWrapper}>
                            <table style={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Blood Group</th>
                                        <th>Available Units</th>
                                        <th>Last Updated</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {inventory.map(item => (
                                        <tr key={item.id}>
                                            <td><strong>{item.blood_group}</strong></td>
                                            <td>{item.units}</td>
                                            <td>
                                                {item.updated_at
                                                    ? new Date(item.updated_at).toLocaleDateString()
                                                    : '-'}
                                            </td>
                                            <td>
                                                <button
                                                    style={styles.editButton}
                                                    onClick={() => openEditForm(item)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    style={styles.deleteButton}
                                                    onClick={() => deleteInventory(item.id)}
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section style={styles.panel}>
                    <div style={styles.panelHeader}>
                        <h2>My Blood Requests</h2>
                        <span>{requests.length} requests</span>
                    </div>

                    {requests.length === 0 ? (
                        <p style={styles.empty}>No blood requests found.</p>
                    ) : (
                        <div style={styles.tableWrapper}>
                            <table style={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Requester</th>
                                        <th>Blood Group</th>
                                        <th>Units</th>
                                        <th>Required By</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {requests.map(request => (
                                        <tr key={request.id}>
                                            <td>{request.requester_name || '-'}</td>
                                            <td>{request.blood_group}</td>
                                            <td>{request.units}</td>
                                            <td>
                                                {request.required_by
                                                    ? new Date(request.required_by).toLocaleDateString()
                                                    : '-'}
                                            </td>
                                            <td>
                                                <span style={{
                                                    ...styles.requestStatus,
                                                    background:
                                                        request.status === 'approved'
                                                            ? '#dcfce7'
                                                            : request.status === 'rejected'
                                                                ? '#fee2e2'
                                                                : '#fef3c7'
                                                }}>
                                                    {request.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section style={styles.panel}>
                    <h2>My Hospital Profile</h2>

                    {profile && (
                        <div style={styles.profileGrid}>
                            <p><strong>Hospital Name:</strong> {profile.hospital_name}</p>
                            <p><strong>Email:</strong> {profile.email}</p>
                            <p><strong>Phone:</strong> {profile.phone || '-'}</p>
                            <p><strong>Address:</strong> {profile.address || '-'}</p>
                            <p><strong>City:</strong> {profile.city || '-'}</p>
                            <p><strong>State:</strong> {profile.state || '-'}</p>
                        </div>
                    )}
                </section>

                <button style={styles.refresh} onClick={loadDashboard}>
                    ↻ Refresh Dashboard
                </button>
            </main>
        </div>
    );
}

const styles = {
    page: {
        minHeight: '100vh',
        background: '#f4f6fa',
        fontFamily: 'Arial, sans-serif',
        color: '#1e293b'
    },
    header: {
        background: '#ffffff',
        padding: '18px 5%',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 2px 10px rgba(0,0,0,0.06)'
    },
    logo: {
        margin: 0,
        color: '#dc2626'
    },
    subtitle: {
        margin: '5px 0 0',
        color: '#64748b'
    },
    logout: {
        background: '#dc2626',
        color: 'white',
        border: 'none',
        padding: '10px 20px',
        borderRadius: '7px',
        cursor: 'pointer'
    },
    main: {
        maxWidth: '1200px',
        margin: 'auto',
        padding: '30px 20px'
    },
    welcome: {
        background: '#ffffff',
        padding: '25px',
        borderRadius: '12px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '15px',
        marginBottom: '30px'
    },
    status: {
        padding: '9px 15px',
        borderRadius: '20px',
        fontWeight: 'bold'
    },
    sectionTitle: {
        marginBottom: '18px'
    },
    cards: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '18px',
        marginBottom: '30px'
    },
    card: {
        background: 'white',
        padding: '22px',
        borderRadius: '12px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
    },
    icon: {
        width: '45px',
        height: '45px',
        borderRadius: '10px',
        display: 'grid',
        placeItems: 'center',
        fontSize: '23px'
    },
    button: {
        padding: '10px 20px',
        background: '#dc2626',
        color: 'white',
        border: 'none',
        borderRadius: '7px',
        cursor: 'pointer'
    },
    secondaryButton: {
        padding: '10px 20px',
        marginLeft: '10px',
        cursor: 'pointer'
    },
    panel: {
        background: 'white',
        padding: '24px',
        borderRadius: '12px',
        marginBottom: '25px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
    },
    panelHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
    },
    inventoryActions: {
        display: 'flex',
        alignItems: 'center',
        gap: '15px',
        flexWrap: 'wrap'
    },
    addButton: {
        background: '#16a34a',
        color: 'white',
        border: 'none',
        padding: '10px 16px',
        borderRadius: '7px',
        cursor: 'pointer'
    },
    editButton: {
        background: '#2563eb',
        color: 'white',
        border: 'none',
        padding: '7px 12px',
        borderRadius: '5px',
        cursor: 'pointer',
        marginRight: '7px'
    },
    deleteButton: {
        background: '#dc2626',
        color: 'white',
        border: 'none',
        padding: '7px 12px',
        borderRadius: '5px',
        cursor: 'pointer'
    },
    cancelButton: {
        background: '#64748b',
        color: 'white',
        border: 'none',
        padding: '10px 16px',
        borderRadius: '7px',
        cursor: 'pointer'
    },
    form: {
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        padding: '20px',
        borderRadius: '10px',
        marginTop: '20px',
        marginBottom: '20px',
        maxWidth: '500px'
    },
    label: {
        display: 'block',
        marginTop: '12px',
        marginBottom: '6px',
        fontWeight: 'bold'
    },
    input: {
        width: '100%',
        boxSizing: 'border-box',
        padding: '11px',
        border: '1px solid #cbd5e1',
        borderRadius: '6px',
        background: 'white'
    },
    formActions: {
        display: 'flex',
        gap: '10px',
        marginTop: '18px'
    },
    message: {
        padding: '10px',
        background: '#eff6ff',
        color: '#1d4ed8',
        borderRadius: '6px',
        marginTop: '15px'
    },
    tableWrapper: {
        width: '100%',
        overflowX: 'auto'
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        marginTop: '15px',
        textAlign: 'left'
    },
    empty: {
        color: '#64748b',
        padding: '15px 0'
    },
    requestStatus: {
        padding: '6px 10px',
        borderRadius: '15px',
        textTransform: 'capitalize',
        fontSize: '13px'
    },
    profileGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '5px 20px'
    },
    refresh: {
        background: '#1e293b',
        color: 'white',
        padding: '12px 20px',
        border: 'none',
        borderRadius: '7px',
        cursor: 'pointer'
    },
    center: {
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '15px',
        fontFamily: 'Arial, sans-serif',
        textAlign: 'center',
        padding: '20px'
    }
};

export default HospitalDashboard;
