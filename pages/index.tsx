import Head from 'next/head';
import Script from 'next/script';
import { useEffect, useMemo, useRef, useState } from 'react';

type Player = { name: string; avatar: string; event: string; username: string };
type Game = { name: string; description: string; code: string; icon: string; categoryIds: number[] };
type Category = { id: number; name: string };

declare global {
  interface Window {
    comeon: any;
  }
}

export default function Home() {
  const [view, setView] = useState<'login' | 'casino' | 'ingame'>('login');
  const [player, setPlayer] = useState<Player | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (view === 'ingame' && selectedGame) {
      const t = setTimeout(() => {
        if (window.comeon && typeof window.comeon.game?.launch === 'function') {
          window.comeon.game.launch(selectedGame.code);
        }
      }, 0);
      return () => clearTimeout(t);
    }
  }, [view, selectedGame]);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return games.filter(g => {
      const matchesText = !q || g.name.toLowerCase().includes(q) || g.description.toLowerCase().includes(q);
      const matchesCat = categoryId == null || g.categoryIds.includes(categoryId);
      return matchesText && matchesCat;
    });
  }, [games, search, categoryId]);

  async function doLogin(e: React.FormEvent) {
    e.preventDefault();
    const username = usernameRef.current?.value?.trim() || '';
    const password = passwordRef.current?.value || '';
    if (!username || !password) return;
    try {
      const res = await fetch('/login', {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if (!res.ok) throw new Error('Invalid credentials');
      const data = await res.json();
      const p: Player = { ...data.player, username };
      setPlayer(p);
      const [gamesRes, catsRes] = await Promise.all([
        fetch('/games'),
        fetch('/categories')
      ]);
      setGames(await gamesRes.json());
      setCategories(await catsRes.json());
      setSearch('');
      setCategoryId(null);
      setView('casino');
    } catch (err) {
      alert('Login failed. Please check username/password.');
    }
  }

  async function doLogout() {
    if (!player) return;
    try {
      await fetch('/logout', {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: player.username })
      });
    } catch {}
    setPlayer(null);
    setGames([]);
    setCategories([]);
    setSelectedGame(null);
    if (usernameRef.current) usernameRef.current.value = '';
    if (passwordRef.current) passwordRef.current.value = '';
    setView('login');
  }

  function playGame(g: Game) {
    setSelectedGame(g);
    setView('ingame');
  }

  return (
    <>
      <Head>
        <title>ComeOn Frontend Test</title>
        <link rel="icon" href="/images/favicon.ico" />
      </Head>
      <Script src="/lib/comeon.game-1.1.min.js" strategy="beforeInteractive" />

      <div className="ui one column center aligned page grid">
        <div className="column twelve wide">
          <img src="/images/logo.svg" alt="logo" />
        </div>
      </div>

      <div className="main container">
        {view === 'login' && (
          <div className="login" style={{ display: 'block' }}>
            <div className="ui grid centered">
              <form onSubmit={doLogin} className="ui form">
                <div className="fields">
                  <div className="required field">
                    <div className="ui icon input">
                      <input ref={usernameRef} type="text" name="username" placeholder="Username" />
                      <i className="user icon"></i>
                    </div>
                  </div>
                  <div className="required field">
                    <div className="ui icon input">
                      <input ref={passwordRef} type="password" name="password" placeholder="Password" />
                      <i className="lock icon"></i>
                    </div>
                  </div>
                  <div className="field">
                    <div className="ui icon input">
                      <input type="submit" value="Login" />
                      <i className="right chevron icon"></i>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {view === 'casino' && player && (
          <div className="casino" style={{ display: 'block' }}>
            <div className="ui grid centered">
              <div className="twelve wide column">
                <div className="ui list">
                  <div className="player item">
                    <img className="ui avatar image" src={`/${player.avatar}`} alt="avatar" />
                    <div className="content">
                      <div className="header"><b className="name">{player.name}</b></div>
                      <div className="description event">{player.event}</div>
                    </div>
                  </div>
                </div>
                <div className="logout ui left floated secondary button inverted" onClick={doLogout}>
                  <i className="left chevron icon"></i>Log Out
                </div>
              </div>
              <div className="four wide column">
                <div className="search ui small icon input ">
                  <input type="text" placeholder="Search Game" value={search} onChange={e => setSearch(e.target.value)} />
                  <i className="search icon"></i>
                </div>
              </div>
            </div>

            <div className="ui grid">
              <div className="twelve wide column">
                <h3 className="ui dividing header">Games</h3>
                <div className="ui relaxed divided game items links">
                  {filteredGames.map(g => (
                    <div key={g.code} className="game item">
                      <div className="ui small image">
                        <img src={`/${g.icon}`} alt="game-icon" />
                      </div>
                      <div className="content">
                        <div className="header"><b className="name">{g.name}</b></div>
                        <div className="description">{g.description}</div>
                        <div className="extra">
                          <div className="play ui right floated secondary button inverted" onClick={() => playGame(g)}>
                            Play
                            <i className="right chevron icon"></i>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="four wide column">
                <h3 className="ui dividing header">Categories</h3>
                <div className="ui selection animated list category items">
                  <div className={`category item ${categoryId == null ? 'active' : ''}`} onClick={() => setCategoryId(null)}>
                    <div className="content"><div className="header">All</div></div>
                  </div>
                  {categories.map(c => (
                    <div key={c.id} className={`category item ${categoryId === c.id ? 'active' : ''}`} onClick={() => setCategoryId(c.id)}>
                      <div className="content"><div className="header">{c.name}</div></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'ingame' && selectedGame && (
          <div className="ingame" style={{ display: 'block' }}>
            <div className="ui grid centered">
              <div className="three wide column">
                <div className="ui right floated secondary button inverted" onClick={() => setView('casino')}>
                  <i className="left chevron icon"></i>Back
                </div>
              </div>
              <div className="ten wide column">
                <div id="game-launch"></div>
              </div>
              <div className="three wide column" />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
