import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';

function App() {
    const [user, setUser] = useState(null);

    const [isServerReady, setIsServerReady] = useState(false);

    const [allUsers, setAllUsers] = useState([]);
    const [currentWeek, setCurrentWeek] = useState(getCurrentWeekString());
    const [weekData, setWeekData] = useState({});
    const [filterText, setFilterText] = useState("");
    const [newUser, setNewUser] = useState({ discordId: '', username: '' });

    const [myDuties, setMyDuties] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedUserHistory, setSelectedUserHistory] = useState([]);

    const api = axios.create({ baseURL: '/api', withCredentials: true });

    useEffect(() => {
        const wakeUpBackend = async () => {
            try {
                await api.get('/health');

                setIsServerReady(true);

                checkLogin();

            } catch (error) {
                console.log("A szerver alszik... Ébresztés újra 2mp múlva...");
                setTimeout(wakeUpBackend, 2000);
            }
        };

        wakeUpBackend();
    }, []);

    useEffect(() => {
        if (user) {
            if (user.isAdmin) {
                loadAdminData(currentWeek);
            } else {
                loadUserData();
            }
        }
    }, [user, currentWeek]);

    const checkLogin = () => { api.get('/user').then(res => setUser(res.data)).catch(() => setUser(null)); };

    const loadAdminData = async (weekToFetch) => {
        try {
            setWeekData({});

            const res = await api.get(`/admin/week-data?week=${weekToFetch}`);

            if (res.data && res.data.weekData) {
                setWeekData(res.data.weekData);
            }

            if (res.data && res.data.allUsers) {
                setAllUsers(res.data.allUsers);
            } else {
                const usersRes = await api.get('/admin/users');
                setAllUsers(usersRes.data);
            }

        } catch (err) {
            console.error("Hiba az adatok betöltésekor:", err);
        }
    };

    const loadUserData = async () => {
        try {
            const res = await api.get('/duties');
            setMyDuties(sortDuties(res.data));
        } catch (err) { console.error(err); }
    };

    const handleViewUserHistory = (targetUser) => {
        setSelectedUser(targetUser);
        api.get(`/admin/user-history?discordId=${targetUser.discordId}`)
            .then(res => { setSelectedUserHistory(sortDuties(res.data)); })
            .catch(err => alert("HIBA AZ ADATOK LEKÉRÉSÉNÉL"));
    };
    const closeUserModal = () => { setSelectedUser(null); setSelectedUserHistory([]); };

    const handleAddUser = (e) => {
        e.preventDefault();
        api.post('/admin/users', newUser).then(() => {
            alert("FELHASZNÁLÓ RÖGZÍTVE");
            setNewUser({ discordId: '', username: '' });
            loadAdminData();
        }).catch(err => alert("HIBA: " + (err.response?.data || "Ismeretlen")));
    };

    const handleDeleteUser = (discordId, username, e) => {
        e.stopPropagation();

        if (window.confirm(`Biztosan törölni akarod ezt a felhasználót?\n${username}`)) {
            api.delete(`/admin/users/${discordId}`)
                .then(() => {
                    loadAdminData();
                })
                .catch(err => alert("Hiba a törlésnél!"));
        }
    };

    const handleSaveWeek = () => {
        const payload = allUsers.map(u => ({
            targetDiscordUserId: u.discordId,
            week: currentWeek,
            dutyHours: weekData[u.discordId]?.dutyHours || "",
            reportCount: weekData[u.discordId]?.reportCount || ""
        })).filter(rec => rec.dutyHours !== "" || rec.reportCount !== "");

        api.post('/admin/save-batch', payload)
            .then(() => {
                alert("ADATOK MENTVE");
                loadAdminData(currentWeek);
            })
            .catch(() => alert("HIBA A MENTÉSNÉL"));
    };

    const handleInputChange = (id, field, value) => {
        setWeekData(prev => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
    };

    function stepWeek(direction) {
        let [year, week] = currentWeek.split('-W').map(Number);
        week += direction;
        if (week > 52) { week = 1; year++; }
        else if (week < 1) { week = 52; year--; }
        setCurrentWeek(`${year}-W${week.toString().padStart(2, '0')}`);
    }

    function sortDuties(data) { return data.sort((a, b) => b.week.localeCompare(a.week)); }
    function getCurrentWeekString() {
        const d = new Date();
        const year = d.getFullYear();
        const week = getWeekNumber(d).toString().padStart(2, '0');
        return `${year}-W${week}`;
    }
    function getWeekNumber(d) {
        d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay()||7));
        var yearStart = new Date(Date.UTC(d.getUTCFullYear(),0,1));
        return Math.ceil(( ( (d - yearStart) / 86400000) + 1)/7);
    }

    function formatWeekInterval(weekStr) {
        if (!weekStr) return "-";
        const [yearStr, weekStrRaw] = weekStr.split('-W');
        const year = parseInt(yearStr);
        const week = parseInt(weekStrRaw);

        const simple = new Date(year, 0, 4);
        const dayShift = simple.getDay() || 7;
        const startOfWeek = new Date(simple.getFullYear(), 0, 4 - dayShift + 1);
        startOfWeek.setDate(startOfWeek.getDate() + (week - 1) * 7);

        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(endOfWeek.getDate() + 6);

        const format = (date) => {
            const m = (date.getMonth() + 1).toString().padStart(2, '0');
            const d = date.getDate().toString().padStart(2, '0');
            return `${m}.${d}.`;
        };

        return `${format(startOfWeek)} – ${format(endOfWeek)}`;
    }

    if (!isServerReady) return (
        <div className="login-container">
            <div className="login-card">
                <h1 className="app-title" style={{marginBottom: '20px'}}>SYSTEM BOOT...</h1>
                <div className="loader"></div>
                <p style={{color: 'var(--accent-orange)', marginTop: '20px', letterSpacing: '1px'}}>
                    A SZERVER ÉBREDEZIK... <br/>
                    <small style={{color: '#64748b'}}>(Ez eltarthat 30-50 másodpercig)</small>
                </p>
            </div>
        </div>
    );

    if (!user) return (
        <div className="login-container">
            <div className="login-card">
                <h1 className="app-title">RV-LEGACY DUTY TRACKER SYSTEM</h1>
                <button onClick={() => window.location.href = '/oauth2/authorization/discord'} className="btn-discord">
                    LOGIN WITH DISCORD
                </button>
            </div>
        </div>
    );

    return (
        <div className="container">
            <header className="header">
                <h2>{user.isAdmin ? "ADMINISTRATOR" : "USER"}: <strong>{user.username}</strong></h2>
            </header>

            {user.isAdmin ? (
                <div className="admin-grid">
                    <div className="cyber-card">
                        <h3 className="section-title">ÚJ FELHASZNÁLÓ RÖGZÍTÉSE</h3>
                        <form onSubmit={handleAddUser} className="flex-form">
                            <input placeholder="DISCORD ID" value={newUser.discordId} onChange={e=>setNewUser({...newUser, discordId:e.target.value})} required />
                            <input placeholder="NÉV" value={newUser.username} onChange={e=>setNewUser({...newUser, username:e.target.value})} required />
                            <button className="btn-add">HOZZÁADÁS</button>
                        </form>
                    </div>

                    <div className="cyber-card">
                        <div className="table-controls">
                            <div className="control-group">
                                <button className="btn-arrow" onClick={() => stepWeek(-1)}>◀</button>
                                <div className="week-display">
                                    <span className="week-label">{formatWeekInterval(currentWeek)}</span>
                                    <input type="week" value={currentWeek} onChange={(e) => setCurrentWeek(e.target.value)} className="week-input-inline" style={{opacity: 0, position: 'absolute', width: '100%', height: '100%', cursor: 'pointer', left:0, top:0}} />
                                </div>
                                <button className="btn-arrow" onClick={() => stepWeek(1)}>▶</button>
                            </div>
                            <input placeholder="KERESÉS..." className="search-input" onChange={e => setFilterText(e.target.value)}/>
                            <button onClick={handleSaveWeek} className="btn-save-main">MENTÉS</button>
                        </div>

                        <table className="matrix-table">
                            <thead>
                            <tr>
                                <th>NÉV</th>
                                <th style={{textAlign:'center'}}>DUTY ÓRA</th>
                                <th style={{textAlign:'center'}}>REPORT SZÁM</th>
                            </tr>
                            </thead>
                            <tbody>
                            {allUsers.filter(u => u.username.toLowerCase().includes(filterText.toLowerCase())).map(u => (
                                <tr key={u.discordId}>
                                    <td onClick={() => handleViewUserHistory(u)} className="clickable-name-cell">
                                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                                            <div>
                                                <span className="user-name clickable">{u.username}</span>
                                                <span className="user-id">{u.discordId}</span>
                                            </div>

                                            <button
                                                className="btn-delete-icon"
                                                onClick={(e) => handleDeleteUser(u.discordId, u.username, e)}
                                                title="Felhasználó törlése"
                                            >
                                                X
                                            </button>
                                        </div>
                                    </td>
                                    <td style={{textAlign:'center'}}>
                                        <input className="data-input" value={weekData[u.discordId]?.dutyHours || ''} onChange={e => handleInputChange(u.discordId, 'dutyHours', e.target.value)} placeholder="-" />
                                    </td>
                                    <td style={{textAlign:'center'}}>
                                        <input className="data-input" value={weekData[u.discordId]?.reportCount || ''} onChange={e => handleInputChange(u.discordId, 'reportCount', e.target.value)} placeholder="-" />
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                        {allUsers.length === 0 && <div className="empty-msg">NINCS MEGJELENÍTHETŐ FELHASZNÁLÓ</div>}
                    </div>
                </div>
            ) : (
                <div className="cyber-card">
                    <h3 className="section-title">SZEMÉLYES STATISZTIKA</h3>
                    <HistoryTable duties={myDuties} formatFunc={formatWeekInterval} />
                </div>
            )}

            {selectedUser && (
                <div className="modal-overlay" onClick={closeUserModal}>
                    <div className="modal-content cyber-card" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{selectedUser.username} <small>({selectedUser.discordId})</small></h3>
                            <button onClick={closeUserModal} className="btn-close">X</button>
                        </div>
                        <div className="modal-body">
                            <h4 className="section-title">ELŐZMÉNYEK</h4>
                            <HistoryTable duties={selectedUserHistory} formatFunc={formatWeekInterval} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function HistoryTable({ duties, formatFunc }) {
    return (
        <table className="matrix-table">
            <thead>
            <tr>
                <th>HÉT</th>
                <th style={{textAlign: 'center'}}>DUTY ÓRA</th>
                <th style={{textAlign: 'center'}}>REPORT SZÁM</th>
            </tr>
            </thead>
            <tbody>
            {duties.length > 0 ? (
                duties.map(d => (
                    <tr key={d.id}>
                        <td className="date-cell">
                            {formatFunc(d.week)}
                        </td>
                        <td style={{textAlign: 'center'}}>
                            <span className="value-hours">{d.dutyHours}</span><span className="unit">ÓRA</span>
                        </td>
                        <td style={{textAlign: 'center'}}>
                            <span className="value-report">{d.reportCount}</span><span className="unit">DB</span>
                        </td>
                    </tr>
                ))
            ) : (
                <tr><td colSpan="3" className="empty-msg">NINCS RÖGZÍTETT ADAT</td></tr>
            )}
            </tbody>
        </table>
    );
}

export default App;