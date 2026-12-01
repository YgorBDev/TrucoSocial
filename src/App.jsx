import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowDownLeft,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Crown,
  Flame,
  Heart,
  Home,
  ImagePlus,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  Save,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { isBackendEnabled, apiRequest } from "./lib/api";

function emptyStore() {
  return {
    users: [],
    posts: [],
    notifications: [],
    games: [],
    following: [],
    currentUser: null,
  };
}

async function loadAccountData() {
  const [posts, users, games, notifications, following] = await Promise.all([
    apiRequest("/api/publicacoes"),
    apiRequest("/api/usuarios"),
    apiRequest("/api/partidas"),
    apiRequest("/api/notificacoes"),
    apiRequest("/api/seguidores"),
  ]);
  return { posts, users, games, notifications, following };
}

function findUser(users, id) {
  return users.find((user) => user.id === id) || null;
}

function avatarUrl(user) {
  return user?.avatar
    || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "Jogador")}&background=1f7048&color=fff`;
}

function App() {
  const [store, setStore] = useState(emptyStore);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [startupError, setStartupError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const viewer = store.currentUser;
  const [remoteReady, setRemoteReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        if (!isBackendEnabled) {
          setStartupError("Configure VITE_API_URL e conecte o backend ao PostgreSQL para entrar ou criar uma conta.");
          return;
        }
        const user = await apiRequest("/api/auth/me");
        if (!user) return;
        const accountData = await loadAccountData();
        if (active) setStore({ ...emptyStore(), ...accountData, currentUser: user });
      } catch (error) {
        if (active) setStartupError(error.message);
      } finally {
        if (active) setRemoteReady(true);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(""), 3400);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  function updateStore(updater) {
    setStore((current) => (typeof updater === "function" ? updater(current) : updater));
  }

  async function toggleLike(post) {
    const userId = viewer.id;
    const liked = !post.liked;
    try {
      await apiRequest(`/api/publicacoes/${post.id}/curtidas`, {
        method: liked ? "POST" : "DELETE",
      });
    } catch (error) {
      setToast(error.message);
      return;
    }
    updateStore((current) => ({
      ...current,
      posts: current.posts.map((item) =>
        item.id === post.id
          ? { ...item, liked, likes: Math.max(0, item.likes + (liked ? 1 : -1)) }
          : item,
      ),
    }));
  }

  async function addComment(postId, text) {
    let comment;
    try {
      comment = await apiRequest("/api/comentarios", {
        method: "POST",
        body: JSON.stringify({ publicacaoId: postId, usuarioId: viewer.id, conteudo: text }),
      });
    } catch (error) {
      setToast(error.message);
      return false;
    }
    updateStore((current) => ({
      ...current,
      posts: current.posts.map((post) =>
        post.id === postId ? { ...post, comments: [...post.comments, comment] } : post,
      ),
    }));
    return true;
  }

  async function toggleFollow(userId) {
    const isFollowing = store.following.includes(userId);
    try {
      await apiRequest(`/api/usuarios/${userId}/seguidores`, {
        method: isFollowing ? "DELETE" : "POST",
        body: JSON.stringify({ seguidorId: viewer.id }),
      });
    } catch (error) {
      setToast(error.message);
      return;
    }
    updateStore((current) => ({
      ...current,
      following: isFollowing
        ? current.following.filter((id) => id !== userId)
        : [...current.following, userId],
    }));
  }

  async function createPost({ caption, image }) {
    const savedPost = await apiRequest("/api/publicacoes", {
      method: "POST",
      body: JSON.stringify({ usuarioId: viewer.id, conteudo: caption, imagemUrl: image || "" }),
    });
    updateStore((current) => ({ ...current, posts: [savedPost, ...current.posts] }));
    navigate("/");
    setToast("Sua história já está na mesa! 🃏");
  }

  async function uploadImage(file) {
    const body = new FormData();
    body.append("arquivo", file);
    const result = await apiRequest("/api/imagenes", { method: "POST", body });
    return result.url;
  }

  async function updateAvatar(file) {
    const url = await uploadImage(file);
    const updatedUser = await apiRequest("/api/usuarios/me/foto", {
      method: "POST",
      body: JSON.stringify({ fotoUrl: url }),
    });
    updateStore((current) => ({
      ...current,
      currentUser: updatedUser,
      users: current.users.map((user) => (user.id === updatedUser.id ? updatedUser : user)),
    }));
    setToast("Sua foto de perfil foi atualizada.");
  }

  async function updateName(name) {
    const updatedUser = await apiRequest("/api/usuarios/me", {
      method: "PATCH",
      body: JSON.stringify({ nome: name }),
    });
    updateStore((current) => ({
      ...current,
      currentUser: updatedUser,
      users: current.users.map((user) => (user.id === updatedUser.id ? updatedUser : user)),
    }));
    setToast("Seu nome foi atualizado.");
  }

  async function logout() {
    await apiRequest("/api/auth/logout", { method: "POST" });
    setStore(emptyStore());
    setStartupError("");
    navigate("/login", { replace: true });
  }

  async function createChallenge(partnerId, message) {
    await apiRequest("/api/desafios", {
      method: "POST",
      body: JSON.stringify({ parceiroId: partnerId, mensagem: message }),
    });
    setToast("Desafio enviado. Que comecem os sinais! 🃏");
  }

  async function createGame(game) {
    const savedGame = await apiRequest("/api/partidas", {
      method: "POST",
      body: JSON.stringify({
        criadorId: viewer.id,
        jogadores: game.jogadores,
        duplaVencedora: game.duplaVencedora,
        resultado: game.resultado,
        fotoUrl: game.fotoUrl || "",
      }),
    });
    updateStore((current) => ({ ...current, games: [savedGame, ...(current.games || [])] }));
    setToast("Partida registrada. Valeu pela história! 🏆");
  }

  async function authenticate(credentials, register) {
    const user = await apiRequest(register ? "/api/auth/cadastro" : "/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    const accountData = await loadAccountData();
    setStore({ ...emptyStore(), ...accountData, currentUser: user });
    setStartupError("");
    navigate("/");
  }

  const context = {
    store,
    viewer,
    search,
    setSearch,
    toast,
    setToast,
    updateStore,
    toggleLike,
    addComment,
    toggleFollow,
    createPost,
    uploadImage,
    updateAvatar,
    updateName,
    logout,
    createChallenge,
    createGame,
    authenticate,
    menuOpen,
    setMenuOpen,
    remoteReady,
    startupError,
  };

  return (
    <>
      <Routes>
        <Route path="/login" element={
          !remoteReady ? <LoadingState /> : store.currentUser
            ? <Navigate to="/" replace />
            : <AuthPage onSubmit={authenticate} startupError={startupError} />
        } />
        <Route path="/cadastro" element={
          !remoteReady ? <LoadingState /> : store.currentUser
            ? <Navigate to="/" replace />
            : <AuthPage register onSubmit={authenticate} startupError={startupError} />
        } />
        <Route path="*" element={
          !remoteReady ? <LoadingState /> : store.currentUser
            ? <AppShell context={context} />
            : <Navigate to="/login" replace />
        } />
      </Routes>
      {toast && (
        <div className="toast" role="status">
          <span className="toast-mark"><Check size={16} /></span>
          {toast}
          <button type="button" aria-label="Fechar mensagem" onClick={() => setToast("")}><X size={15} /></button>
        </div>
      )}
    </>
  );
}

function LoadingState() {
  return <main className="loading-state"><span className="spinner" /> Preparando a mesa...</main>;
}

function AppShell({ context }) {
  const location = useLocation();
  const pageTitle =
    location.pathname === "/"
      ? "Seu feed"
      : location.pathname.includes("explorar")
        ? "Explorar"
        : location.pathname.includes("comunidade")
          ? "Comunidade"
          : location.pathname.includes("notificacoes")
            ? "Notificações"
            : location.pathname === "/configuracoes"
              ? "Configurações"
            : location.pathname.includes("criar")
              ? "Nova publicação"
              : "Seu perfil";

  return (
    <div className="app-frame">
      {context.menuOpen && (
        <button className="mobile-backdrop" aria-label="Fechar menu" onClick={() => context.setMenuOpen(false)} />
      )}
      <Sidebar context={context} />
      <div className="page-column">
        <Header context={context} pageTitle={pageTitle} />
        <main className="main-content">
          {!context.remoteReady ? (
            <div className="loading-state"><span className="spinner" /> Preparando a mesa...</div>
          ) : (
            <Routes>
              <Route path="/" element={<FeedPage context={context} />} />
              <Route path="/explorar" element={<ExplorePage context={context} />} />
              <Route path="/comunidade" element={<CommunityPage context={context} />} />
              <Route path="/notificacoes" element={<NotificationsPage context={context} />} />
              <Route path="/configuracoes" element={<SettingsPage context={context} />} />
              <Route path="/perfil" element={<ProfilePage context={context} />} />
              <Route path="/perfil/:userId" element={<ProfilePage context={context} />} />
              <Route path="/criar" element={<CreatePage context={context} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          )}
        </main>
      </div>
    </div>
  );
}

function Brand({ compact = false }) {
  return (
    <Link className={`brand ${compact ? "brand-compact" : ""}`} to="/" aria-label="TrucoSocial, início">
      <span className="brand-icon" aria-hidden="true">
        <span className="brand-card brand-card-back">♣</span>
        <span className="brand-card brand-card-front">♠</span>
      </span>
      <span className="brand-word">truco<span>social</span><i>.</i></span>
    </Link>
  );
}

const navItems = [
  { to: "/", label: "Início", Icon: Home },
  { to: "/explorar", label: "Explorar", Icon: Compass },
  { to: "/comunidade", label: "Comunidade", Icon: Users },
  { to: "/notificacoes", label: "Notificações", Icon: Bell, badge: true },
];

function Sidebar({ context }) {
  const location = useLocation();
  return (
    <aside className={`sidebar ${context.menuOpen ? "sidebar-open" : ""}`}>
      <div className="sidebar-brand"><Brand /></div>
      <div className="sidebar-label">SUA MESA</div>
      <nav className="side-nav" aria-label="Navegação principal">
        {navItems.map(({ to, label, Icon, badge }) => (
          <Link key={to} to={to} className={`nav-link ${location.pathname === to ? "nav-link-active" : ""}`}>
            <Icon size={20} strokeWidth={1.9} />
            <span>{label}</span>
            {badge && context.store.notifications.some((notification) => !notification.read) && (
              <span className="nav-count">
                {context.store.notifications.filter((notification) => !notification.read).length}
              </span>
            )}
          </Link>
        ))}
      </nav>
      <div className="side-divider" />
      <div className="sidebar-label">NA RODA</div>
      <Link to="/comunidade?parceiros=1" className="nav-link">
        <Swords size={20} strokeWidth={1.9} /><span>Encontrar dupla</span>
      </Link>
      <Link to="/explorar?partidas=1" className="nav-link">
        <Trophy size={20} strokeWidth={1.9} /><span>Partidas</span>
      </Link>
      <div className="sidebar-promo">
        <span className="promo-suit">♦</span>
        <div className="promo-kicker">UMA BOA DUPLA</div>
        <p>O próximo truco pode começar com uma nova amizade.</p>
        <Link to="/comunidade">Encontrar parceiro <ArrowRight size={14} /></Link>
      </div>
      <div className="sidebar-bottom">
        <Link to="/configuracoes" className={`nav-link settings-link ${location.pathname === "/configuracoes" ? "nav-link-active" : ""}`}>
          <Settings size={19} /><span>Configurações</span>
        </Link>
        <Link className="mini-profile" to="/perfil">
          <img src={avatarUrl(context.viewer)} alt="" />
          <span className="mini-profile-copy"><strong>{context.viewer.name}</strong><small>{context.viewer.level}</small></span>
          <MoreHorizontal size={19} />
        </Link>
      </div>
    </aside>
  );
}

function Header({ context, pageTitle }) {
  const navigate = useNavigate();
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-button mobile-menu-button" type="button" aria-label="Abrir menu" onClick={() => context.setMenuOpen(true)}>
          <Menu size={21} />
        </button>
        <span className="topbar-page">{pageTitle}</span>
      </div>
      <label className="search-box">
        <Search size={18} />
        <input
          aria-label="Pesquisar jogadores ou publicações"
          placeholder="Buscar pessoas, lugares..."
          value={context.search}
          onChange={(event) => context.setSearch(event.target.value)}
          onFocus={() => {
            if (!["/explorar", "/comunidade"].includes(window.location.pathname)) navigate("/explorar");
          }}
        />
        <kbd>⌘ K</kbd>
      </label>
      <div className="topbar-actions">
        <Link to="/notificacoes" className="icon-button notification-button" aria-label="Notificações">
          <Bell size={20} /><span className="notification-dot" />
        </Link>
        <Link to="/criar" className="button button-primary topbar-create"><Plus size={17} /> Criar post</Link>
      </div>
    </header>
  );
}

function PageIntro({ eyebrow, title, description, action }) {
  return (
    <div className="page-intro">
      <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>
      {action}
    </div>
  );
}

function FeedPage({ context }) {
  const recommended = context.store.users.filter(
    (user) => user.id !== context.viewer.id && !context.store.following.includes(user.id),
  );
  return (
    <div className="feed-layout">
      <section className="feed-main">
        <PageIntro
          eyebrow={new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" })
            .format(new Date()).toLocaleUpperCase("pt-BR")}
          title={`Bom dia, ${context.viewer.name.split(" ")[0]}.`}
          description="Que a mão de hoje seja boa. 🃏"
        />
        <div className="feed-section-heading">
          <div><h2>Da sua roda</h2><p>As novidades de quem joga com você.</p></div>
          <button type="button" className="text-button" onClick={() => context.setToast("Você está vendo as publicações mais recentes.")}>
            Mais recentes <ChevronDown size={16} />
          </button>
        </div>
        <div className="posts-list">
          {context.store.posts.map((post) => <PostCard key={post.id} post={post} context={context} />)}
          {!context.store.posts.length && <EmptyState title="Ainda não há publicações" text="Quando alguém compartilhar uma história, ela aparecerá aqui." />}
        </div>
      </section>
      <RightRail context={context} recommended={recommended} />
    </div>
  );
}

function PostCard({ post, context, featured = false }) {
  const author = findUser(context.store.users, post.userId);
  const [comment, setComment] = useState("");
  const [showAllComments, setShowAllComments] = useState(false);

  async function submitComment(event) {
    event.preventDefault();
    const text = comment.trim();
    if (!text) return;
    const saved = await context.addComment(post.id, text);
    if (!saved) return;
    setComment("");
    context.setToast("Comentário publicado.");
  }

  async function sharePost() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/publicacao/${post.id}`);
      context.setToast("Link da publicação copiado!");
    } catch (error) {
      console.error("Não foi possível copiar o link.", error);
      context.setToast("Não foi possível copiar o link neste navegador.");
    }
  }

  const comments = post.comments || [];
  if (!author) return null;

  return (
    <article className={`post-card ${featured ? "post-featured" : ""}`}>
      <header className="post-header">
        <Link className="post-avatar" to={`/perfil/${author.id}`}><img src={avatarUrl(author)} alt={`Foto de ${author.name}`} /></Link>
        <div className="post-author">
          <div className="post-author-line"><Link to={`/perfil/${author.id}`}>{author.name}</Link></div>
          <div className="post-meta"><span>{author.handle}</span><span className="meta-dot">·</span><span>{post.time}</span></div>
        </div>
        <button type="button" className="icon-button post-more" aria-label="Mais opções" onClick={() => context.setToast("Opções da publicação")}>
          <MoreHorizontal size={21} />
        </button>
      </header>
      <div className="post-location"><MapPin size={13} /> {post.place}</div>
      {post.tag && <div className="post-ribbon"><Sparkles size={12} /> {post.tag}</div>}
      {post.caption && <p className="post-caption">{post.caption}</p>}
      {post.image && <img className="post-image" src={post.image} alt={post.imageAlt || "Foto da comunidade"} loading="lazy" />}
      <div className="post-actions">
        <button type="button" className={`post-action like-action ${post.liked ? "is-liked" : ""}`} aria-label={post.liked ? "Descurtir" : "Curtir"} onClick={() => context.toggleLike(post)}>
          <Heart size={20} fill={post.liked ? "currentColor" : "none"} /><span>{post.likes}</span>
        </button>
        <button type="button" className="post-action" aria-label="Comentar" onClick={() => document.getElementById(`comment-${post.id}`)?.focus()}>
          <MessageCircle size={20} /><span>{comments.length}</span>
        </button>
        <button type="button" className="post-action" aria-label="Compartilhar" onClick={sharePost}><Share2 size={19} /></button>
      </div>
      {comments.length > 0 && (
        <div className="comments-preview">
          {comments.slice(showAllComments ? 0 : -2).map((item) => {
            const user = findUser(context.store.users, item.userId);
            return user && <p key={item.id}><strong>{user.handle.replace("@", "")}</strong> {item.text}</p>;
          })}
          {comments.length > 2 && !showAllComments && (
            <button type="button" className="view-comments" onClick={() => setShowAllComments(true)}>Ver todos os {comments.length} comentários</button>
          )}
        </div>
      )}
      <form className="comment-form" onSubmit={submitComment}>
        <input id={`comment-${post.id}`} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Deixe seu comentário..." aria-label="Escreva um comentário" />
        <button type="submit" disabled={!comment.trim()} aria-label="Publicar comentário"><Send size={17} /></button>
      </form>
    </article>
  );
}

function RightRail({ context, recommended }) {
  const champions = context.store.users.slice(0, 3);
  const communityUsers = context.store.users.filter((user) => user.id !== context.viewer.id);
  return (
    <aside className="right-rail">
      <section className="sidebar-card challenge-card">
        <div className="challenge-pattern">♠</div>
        <div className="challenge-kicker">ENCONTRE SUA DUPLA</div>
        <h3>Quem aceita<br />um truco?</h3>
        <p>Conheça os jogadores cadastrados na comunidade.</p>
        <Link to="/comunidade" className="button button-light challenge-button">Encontrar minha dupla <ArrowRight size={15} /></Link>
        <div className="challenge-avatars">
          {communityUsers.slice(0, 3).map((user) => <img key={user.id} src={avatarUrl(user)} alt="" />)}
          <small>{communityUsers.length} {communityUsers.length === 1 ? "jogador cadastrado" : "jogadores cadastrados"}</small>
        </div>
      </section>
      <section className="sidebar-card recommended-card">
        <div className="card-title-row"><div><span className="eyebrow">GENTE BOA DE MESA</span><h3>Talvez você curta</h3></div><Link to="/comunidade" className="round-arrow" aria-label="Ver a comunidade"><ArrowRight size={16} /></Link></div>
        <div className="suggestion-list">
          {(recommended.length ? recommended : champions.filter((user) => user.id !== context.viewer.id)).slice(0, 3).map((user) => (
            <div className="suggestion" key={user.id}>
              <Link to={`/perfil/${user.id}`} className="suggestion-avatar"><img src={avatarUrl(user)} alt="" /></Link>
              <Link to={`/perfil/${user.id}`} className="suggestion-copy"><strong>{user.name}</strong><span>{user.city.split(",")[0]} · {user.level}</span></Link>
              <button type="button" className="follow-icon" aria-label={`Seguir ${user.name}`} onClick={() => context.toggleFollow(user.id)}>
                {context.store.following.includes(user.id) ? <Check size={17} /> : <UserPlus size={17} />}
              </button>
            </div>
          ))}
        </div>
        <Link to="/comunidade" className="card-footer-link">Conhecer mais jogadores <ChevronRight size={15} /></Link>
      </section>
      <section className="sidebar-card ranking-card">
        <div className="card-title-row"><div><span className="eyebrow">COMUNIDADE</span><h3>Jogadores mais seguidos</h3></div><Trophy size={18} className="ranking-icon" /></div>
        {champions.map((user, index) => (
          <Link className="rank-row" to={`/perfil/${user.id}`} key={user.id}>
            <span className={`rank-number ${index === 0 ? "rank-gold" : ""}`}>{String(index + 1).padStart(2, "0")}</span>
            <img src={avatarUrl(user)} alt="" /><span className="rank-name"><strong>{user.name.split(" ")[0]} {user.name.split(" ").slice(-1)[0]}</strong><small>{user.level}</small></span>
            <Crown size={15} className={index === 0 ? "crown-first" : "crown-muted"} />
          </Link>
        ))}
      </section>
      <footer className="rail-footer">Sobre · Regras da comunidade · Privacidade<br /><span>© 2026 TrucoSocial · Feito com ♡ e um zap</span></footer>
    </aside>
  );
}

function ExplorePage({ context }) {
  const query = context.search.trim().toLowerCase();
  const posts = context.store.posts.filter((post) => {
    const author = findUser(context.store.users, post.userId);
    return !query || `${post.caption} ${post.place} ${author.name} ${author.handle}`.toLowerCase().includes(query);
  });
  const users = context.store.users.filter((user) => !query || `${user.name} ${user.handle} ${user.city}`.toLowerCase().includes(query));
  return (
    <div className="wide-page">
      <PageIntro eyebrow="OLHA SÓ O QUE TEM NA MESA" title="Descubra sua próxima dupla." description="Encontre boas histórias, novos parceiros e aquela mesa que estava faltando." />
      <label className="explore-search"><Search size={19} /><input placeholder="Busque por jogador, apelido ou cidade..." value={context.search} onChange={(event) => context.setSearch(event.target.value)} /><span>⌘ K</span></label>
      <div className="explore-feature">
        <div className="explore-feature-copy"><span className="feature-chip"><Flame size={13} /> NA RODA AGORA</span><h2>Gente nova.<br />Desafios bons.<br /><em>Histórias melhores.</em></h2><p>Tem sempre alguém esperando o próximo parceiro pra pedir seis.</p><Link className="button button-light" to="/comunidade">Ver quem está por perto <ArrowRight size={15} /></Link></div>
        <div className="explore-card-art"><span className="art-spark art-spark-one">✳</span><span className="art-spark art-spark-two">✦</span><div className="playing-card card-one"><small>7</small><span>♣</span><small>♣</small></div><div className="playing-card card-two"><small>A</small><span>♦</span><small>♦</small></div><span className="art-caption">a próxima mão<br />pode ser sua</span></div>
      </div>
      <div className="section-heading-line"><div><span className="eyebrow">JOGADORES DA COMUNIDADE</span><h2>{query ? "Quem a gente encontrou" : "Boas pessoas, boas duplas"}</h2></div><span className="results-count">{users.length} jogadores</span></div>
      {users.length ? <div className="player-grid">{users.map((user) => <PlayerCard key={user.id} user={user} context={context} />)}</div> : <EmptyState title="Ninguém nessa mão ainda" text="Tente buscar por outra cidade, nome ou apelido." />}
      <div className="section-heading-line post-discover-heading"><div><span className="eyebrow">HISTÓRIAS DA COMUNIDADE</span><h2>Agora na mesa</h2></div><span className="results-count">{posts.length} publicações</span></div>
      <div className="posts-list">
        {posts.map((post) => <PostCard key={post.id} post={post} context={context} />)}
        {!posts.length && <EmptyState title="Essa mesa está tranquila" text="Faça uma busca diferente ou volte mais tarde." />}
      </div>
    </div>
  );
}

function PlayerCard({ user, context }) {
  const isFollowing = context.store.following.includes(user.id);
  return (
    <article className="player-card">
      <div className={`player-card-cover cover-${user.variant || "green"}`}><span>♣</span></div>
      <Link to={`/perfil/${user.id}`} className="player-card-avatar"><img src={avatarUrl(user)} alt={user.name} /></Link>
      <div className="player-card-content">
        <span className="player-level"><Crown size={13} /> {user.level}</span>
        <Link to={`/perfil/${user.id}`} className="player-card-name">{user.name}</Link>
        <span className="player-card-handle">{user.handle}</span>
        <span className="player-card-city"><MapPin size={13} /> {user.city}</span>
        <p>{user.bio}</p>
        <div className="player-card-stats"><span><strong>{user.followers.toLocaleString("pt-BR")}</strong> seguidores</span><span><strong>{user.following}</strong> seguindo</span></div>
        <button type="button" className={`button ${isFollowing ? "button-following" : "button-outline"}`} onClick={() => context.toggleFollow(user.id)} disabled={user.id === context.viewer.id}>
          {user.id === context.viewer.id ? <><Check size={15} /> Sua conta</> : isFollowing ? <><Check size={15} /> Seguindo</> : <><UserPlus size={15} /> Seguir jogador</>}
        </button>
      </div>
    </article>
  );
}

function CommunityPage({ context }) {
  const query = context.search.trim().toLowerCase();
  const [filter, setFilter] = useState("Todos");
  const [showChallenge, setShowChallenge] = useState(false);
  const [showGameForm, setShowGameForm] = useState(false);
  const users = context.store.users.filter((user) => {
    const matchesSearch = !query || `${user.name} ${user.handle} ${user.city}`.toLowerCase().includes(query);
    const matchesCity = filter === "Todos" || user.city.includes(filter);
    return user.id !== context.viewer.id && matchesSearch && matchesCity;
  });
  const games = context.store.games;
  return (
    <div className="wide-page">
      <PageIntro eyebrow="NINGUÉM JOGA SOZINHO" title="Encontre sua dupla." description="Jogadores da sua cidade, parceiros de outra modalidade e mesas que aceitam revanche." action={<div className="page-action-group"><button type="button" className="button button-outline" onClick={() => setShowGameForm(true)}><Trophy size={15} /> Registrar partida</button><button type="button" className="button button-primary" onClick={() => setShowChallenge(true)}><Swords size={16} /> Criar desafio</button></div>} />
      <section className="community-callout"><span className="callout-ornament">♠</span><span className="callout-dot" /><span className="callout-copy"><strong>Quem aceita um truco?</strong><small>Encontre jogadores cadastrados e convide alguém para a mesa.</small></span></section>
      <div className="community-filters">
        <label className="explore-search"><Search size={18} /><input placeholder="Buscar por nome, apelido ou cidade..." value={context.search} onChange={(event) => context.setSearch(event.target.value)} /></label>
        <label className="city-select"><MapPin size={16} /><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>Todos</option><option>Porto Alegre</option><option>São Paulo</option><option>Belo Horizonte</option><option>Curitiba</option></select><ChevronDown size={15} /></label>
      </div>
      <div className="section-heading-line"><div><span className="eyebrow">PESSOAS NA SUA RODA</span><h2>Gente pronta pra jogar</h2></div><span className="results-count">{users.length} jogadores</span></div>
      {users.length ? <div className="player-grid">{users.map((user) => <PlayerCard key={user.id} user={user} context={context} />)}</div> : <EmptyState title="Ainda não tem ninguém por aqui" text="Tente outra cidade ou chame amigos para a comunidade." />}
      <section className="matches-section"><div className="section-heading-line"><div><span className="eyebrow">PLACAR DA COMUNIDADE</span><h2>Partidas recentes</h2></div><button className="text-button" type="button" onClick={() => setShowGameForm(true)}><Plus size={15} /> Registrar resultado</button></div>
        {games.length ? <div className="match-list">{games.slice(0, 3).map((game) => <article className="match-row" key={game.id}><span className="match-icon"><Trophy size={16} /></span><span className="match-copy"><strong>{game.duplaVencedora || game.dupla_vencedora}</strong><small>{game.jogadores}</small></span><span className="match-score">{game.resultado || "Partida registrada"}</span></article>)}</div> : <p className="matches-empty">Ainda sem resultados. Seja o primeiro a registrar uma partida.</p>}
      </section>
      {showChallenge && <ChallengeDialog context={context} players={users} onClose={() => setShowChallenge(false)} />}
      {showGameForm && <GameDialog context={context} onClose={() => setShowGameForm(false)} />}
    </div>
  );
}

function ChallengeDialog({ context, players, onClose }) {
  const choices = players.length ? players : context.store.users.filter((user) => user.id !== context.viewer.id);
  const [partnerId, setPartnerId] = useState(choices[0]?.id || "");
  const [message, setMessage] = useState("Quem aceita uma partida amistosa?");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!partnerId || !message.trim()) {
      setError("Escolha um jogador e escreva seu convite.");
      return;
    }
    setBusy(true);
    try {
      await context.createChallenge(partnerId, message.trim());
      onClose();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="challenge-title"><button className="dialog-close" type="button" aria-label="Fechar" onClick={onClose}><X size={18} /></button><span className="dialog-icon"><Swords size={20} /></span><span className="eyebrow">UM CONVITE PRA MESA</span><h2 id="challenge-title">Quem vai pro truco?</h2><p>Chame alguém para uma partida amistosa. Sem aposta, só boas histórias.</p><form className="dialog-form" onSubmit={submit}><label>Escolha o parceiro<select value={partnerId} onChange={(event) => setPartnerId(event.target.value)}>{choices.map((user) => <option key={user.id} value={user.id}>{user.name} · {user.city}</option>)}</select></label><label>Seu convite<textarea value={message} maxLength={300} onChange={(event) => setMessage(event.target.value)} /></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary" type="submit" disabled={busy || !choices.length}><Swords size={16} />{busy ? "Enviando..." : "Enviar desafio"}</button></form></section></div>;
}

function GameDialog({ context, onClose }) {
  const [fields, setFields] = useState({
    jogadores: `${context.viewer.name}, `,
    duplaVencedora: "",
    resultado: "",
  });
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!fields.jogadores.trim() || !fields.duplaVencedora.trim()) {
      setError("Informe quem jogou e qual dupla venceu.");
      return;
    }
    setBusy(true);
    try {
      const fotoUrl = photo ? await context.uploadImage(photo) : "";
      await context.createGame({ ...fields, fotoUrl });
      onClose();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="game-title"><button className="dialog-close" type="button" aria-label="Fechar" onClick={onClose}><X size={18} /></button><span className="dialog-icon dialog-icon-gold"><Trophy size={20} /></span><span className="eyebrow">FICOU PRA HISTÓRIA</span><h2 id="game-title">Registre a partida.</h2><p>Compartilhe o resultado com a comunidade.</p><form className="dialog-form" onSubmit={submit}><label>Quem estava na mesa?<input value={fields.jogadores} onChange={(event) => setFields((current) => ({ ...current, jogadores: event.target.value }))} placeholder="Separe os nomes por vírgula" /></label><label>Dupla vencedora<input value={fields.duplaVencedora} onChange={(event) => setFields((current) => ({ ...current, duplaVencedora: event.target.value }))} placeholder="ex: Ana & Beto" /></label><label>Placar (opcional)<input value={fields.resultado} onChange={(event) => setFields((current) => ({ ...current, resultado: event.target.value }))} placeholder="ex: 12 × 9" /></label><label className="dialog-upload"><ImagePlus size={16} />{photo ? photo.name : "Adicionar foto da partida"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setPhoto(event.target.files?.[0] || null)} /></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary" type="submit" disabled={busy}><Trophy size={16} />{busy ? "Salvando..." : "Registrar resultado"}</button></form></section></div>;
}

function NotificationsPage({ context }) {
  const [tab, setTab] = useState("Todas");
  const notifications = context.store.notifications || [];
  async function markAllRead() {
    try {
      await apiRequest("/api/notificacoes/lidas", { method: "POST" });
      context.updateStore((current) => ({
        ...current,
        notifications: current.notifications.map((item) => ({ ...item, read: true })),
      }));
    } catch (error) {
      context.setToast(error.message);
    }
  }
  const visible = notifications.filter((item) => tab === "Todas" || (tab === "Não lidas" && !item.read));
  return (
    <div className="notifications-page">
      <PageIntro eyebrow="A MESA NÃO PARA" title="Sua roda está falando." description="Curtidas, comentários e novas pessoas chegando. Tudo num só lugar." action={<button className="text-button" type="button" onClick={markAllRead}><Check size={15} /> Marcar todas como lidas</button>} />
      <div className="notification-tabs">{["Todas", "Não lidas"].map((item) => <button type="button" onClick={() => setTab(item)} className={tab === item ? "notification-tab-active" : ""} key={item}>{item}{item === "Não lidas" && <span>{notifications.filter((n) => !n.read).length}</span>}</button>)}</div>
      {visible.length ? <div className="notification-list">{visible.map((item) => {
        const user = findUser(context.store.users, item.userId);
        if (!user) return null;
        const Icon = item.type === "like" ? Heart : item.type === "follow" ? UserPlus : MessageCircle;
        return <article className={`notification-item ${!item.read ? "notification-unread" : ""}`} key={item.id}><Link to={`/perfil/${user.id}`}><img src={avatarUrl(user)} alt="" /></Link><span className={`notification-type notification-${item.type}`}><Icon size={14} fill={item.type === "like" ? "currentColor" : "none"} /></span><p><strong>{user.name}</strong> {item.action}<time>{item.time}</time></p><button className="notification-more" type="button" aria-label="Mais opções" onClick={() => context.setToast("Notificação aberta.")}><MoreHorizontal size={19} /></button></article>;
      })}</div> : <EmptyState title="Tudo em dia por aqui" text="Quando sua comunidade interagir, as novidades aparecem aqui." /> }
      <div className="notification-footnote"><Sparkles size={15} /> Você está por dentro de tudo da sua comunidade.</div>
    </div>
  );
}

function ProfilePage({ context }) {
  const { userId } = useParams();
  const user = findUser(context.store.users, userId || context.viewer.id);
  const photoInput = useRef(null);
  const [photoError, setPhotoError] = useState("");
  if (!user) return <EmptyState title="Jogador não encontrado" text="Esse perfil não existe ou não está mais disponível." />;
  const ownProfile = user.id === context.viewer.id;
  const following = context.store.following.includes(user.id);
  const posts = context.store.posts.filter((post) => post.userId === user.id);

  async function changePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await context.updateAvatar(file);
      setPhotoError("");
    } catch (error) {
      setPhotoError(error.message);
    } finally {
      event.target.value = "";
    }
  }

  return (
    <div className="profile-page">
      <div className={`profile-cover cover-${user.variant || "green"}`}><span className="cover-card-suit">♠</span><span className="cover-spark">✳</span></div>
      <section className="profile-overview">
        <img className="profile-avatar" src={avatarUrl(user)} alt={user.name} />
        <div className="profile-overview-actions">
          {ownProfile ? <><input ref={photoInput} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={changePhoto} /><button className="button button-outline" type="button" onClick={() => photoInput.current?.click()}><ImagePlus size={15} /> Alterar foto</button></> : <button className={`button ${following ? "button-following" : "button-primary"}`} type="button" onClick={() => context.toggleFollow(user.id)}>{following ? <><Check size={16} /> Seguindo</> : <><UserPlus size={16} /> Seguir</>}</button>}
          <button type="button" className="icon-button profile-share" aria-label="Compartilhar perfil" onClick={() => context.setToast("Convite da comunidade pronto para compartilhar!")}><Share2 size={18} /></button>
        </div>
        <span className="profile-title"><Crown size={14} /> {user.level}</span>
        <h1>{user.name}</h1><span className="profile-handle">{user.handle}</span>
        <p className="profile-bio">{user.bio}</p>
        <div className="profile-location"><MapPin size={15} /> {user.city} <span>·</span> <span>{user.preferredMode}</span></div>
        <div className="profile-stats"><span><strong>{user.followers.toLocaleString("pt-BR")}</strong> seguidores</span><span><strong>{user.following}</strong> seguindo</span><span><strong>{posts.length}</strong> publicações</span></div>
        {photoError && <p className="form-error" role="alert">{photoError}</p>}
      </section>
      <div className="profile-content-heading"><span className="eyebrow">DA MINHA MESA</span><h2>Histórias e partidas</h2></div>
      {posts.length ? <div className="posts-list">{posts.map((post) => <PostCard key={post.id} post={post} context={context} />)}</div> : <EmptyState title="A primeira história é sua" text="Compartilhe sua última partida com a comunidade." action={<Link className="button button-primary" to="/criar"><Plus size={16} /> Criar publicação</Link>} />}
    </div>
  );
}

function SettingsPage({ context }) {
  const [name, setName] = useState(context.viewer.name);
  const [nameError, setNameError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [busy, setBusy] = useState("");
  const photoInput = useRef(null);
  const nameChanged = name.trim() !== context.viewer.name;

  useEffect(() => {
    setName(context.viewer.name);
  }, [context.viewer.name]);

  async function saveName(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length > 100) {
      setNameError("Informe um nome com até 100 caracteres.");
      return;
    }

    setBusy("name");
    setNameError("");
    try {
      await context.updateName(trimmedName);
    } catch (error) {
      setNameError(error.message);
    } finally {
      setBusy("");
    }
  }

  async function changePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setPhotoError("Escolha uma imagem JPEG, PNG ou WebP.");
      event.target.value = "";
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setPhotoError("A imagem deve ter no máximo 4 MB.");
      event.target.value = "";
      return;
    }

    setBusy("photo");
    setPhotoError("");
    try {
      await context.updateAvatar(file);
    } catch (error) {
      setPhotoError(error.message);
    } finally {
      setBusy("");
      event.target.value = "";
    }
  }

  async function signOut() {
    setBusy("logout");
    setLogoutError("");
    try {
      await context.logout();
    } catch (error) {
      setLogoutError(error.message);
      setBusy("");
    }
  }

  return (
    <div className="settings-page">
      <PageIntro
        eyebrow="SUA CONTA"
        title="Configurações"
        description="Atualize seus dados e gerencie sua sessão."
      />
      <div className="settings-grid">
        <section className="settings-card" aria-labelledby="settings-profile-title">
          <div className="settings-card-heading">
            <span className="settings-card-icon"><Settings size={18} /></span>
            <div>
              <h2 id="settings-profile-title">Perfil</h2>
              <p>Essas informações aparecem para a comunidade.</p>
            </div>
          </div>
          <div className="settings-avatar-row">
            <img src={avatarUrl(context.viewer)} alt={`Foto de ${context.viewer.name}`} />
            <div className="settings-avatar-copy">
              <strong>Foto de perfil</strong>
              <span>JPEG, PNG ou WebP; até 4 MB.</span>
              <input
                ref={photoInput}
                className="visually-hidden"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={changePhoto}
                aria-label="Selecionar nova foto de perfil"
              />
              <button
                className="button button-outline settings-photo-button"
                type="button"
                onClick={() => photoInput.current?.click()}
                disabled={Boolean(busy)}
              >
                <ImagePlus size={15} />
                {busy === "photo" ? "Enviando foto..." : "Alterar foto"}
              </button>
            </div>
          </div>
          {photoError && <p className="form-error" role="alert">{photoError}</p>}
          <form className="settings-form" onSubmit={saveName}>
            <label htmlFor="settings-name">Nome</label>
            <input
              id="settings-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              required
              autoComplete="name"
            />
            {nameError && <p className="form-error" role="alert">{nameError}</p>}
            <button
              className="button button-primary settings-save-button"
              type="submit"
              disabled={Boolean(busy) || !nameChanged}
            >
              <Save size={15} />
              {busy === "name" ? "Salvando..." : "Salvar nome"}
            </button>
          </form>
        </section>
        <section className="settings-card settings-session-card" aria-labelledby="settings-session-title">
          <div className="settings-card-heading">
            <span className="settings-card-icon settings-logout-icon"><LogOut size={18} /></span>
            <div>
              <h2 id="settings-session-title">Sessão</h2>
              <p>Saia da sua conta neste dispositivo.</p>
            </div>
          </div>
          {logoutError && <p className="form-error" role="alert">{logoutError}</p>}
          <button
            className="button settings-logout-button"
            type="button"
            onClick={signOut}
            disabled={Boolean(busy)}
          >
            <LogOut size={15} />
            {busy === "logout" ? "Saindo..." : "Sair da conta"}
          </button>
        </section>
      </div>
    </div>
  );
}

function CreatePage({ context }) {
  const [caption, setCaption] = useState("");
  const [image, setImage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setError("Escolha uma imagem JPEG, PNG ou WebP.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("A imagem deve ter no máximo 4 MB.");
      return;
    }
    setError("");
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function publish(event) {
    event.preventDefault();
    if (!caption.trim() && !image) {
      setError("Conte uma história ou escolha uma foto para publicar.");
      return;
    }
    try {
      const imageUrl = selectedFile ? await context.uploadImage(selectedFile) : image;
      await context.createPost({ caption: caption.trim(), image: imageUrl });
    } catch (submitError) {
      setError(submitError.message);
    }
  }

  return (
    <div className="create-page">
      <PageIntro eyebrow="UM BOM MOMENTO MERECE SER DIVIDIDO" title="Puxe uma cadeira." description="Compartilhe uma jogada, uma foto ou aquela história que só acontece na mesa." />
      <form className="create-card" onSubmit={publish}>
        <div className="create-card-header"><img src={avatarUrl(context.viewer)} alt="" /><div><strong>{context.viewer.name}</strong><span>{context.viewer.city || "Na comunidade TrucoSocial"}</span></div><span className="post-audience"><Users size={14} /> Comunidade</span></div>
        <textarea value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="O que rolou na mesa hoje?" maxLength={500} aria-label="Texto da publicação" />
        <div className="create-hint">Uma boa história fica melhor quando a gente conta pra roda toda. 🃏<span>{caption.length}/500</span></div>
        {previewUrl && <div className="upload-preview"><img src={previewUrl} alt="Prévia da imagem da publicação" /><button type="button" aria-label="Remover imagem" onClick={() => { setImage(""); setSelectedFile(null); setPreviewUrl(""); }}><X size={17} /></button></div>}
        {!previewUrl && image && <div className="upload-preview"><img src={image} alt="Prévia da imagem da publicação" /><button type="button" aria-label="Remover imagem" onClick={() => setImage("")}><X size={17} /></button></div>}
        <div className="create-tools"><label className="upload-control"><ImagePlus size={18} /> Adicionar foto<input type="file" accept="image/*" onChange={handleFile} /></label><span><MapPin size={15} /> {context.viewer.city || "Sua localização"}</span></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="create-footer"><button type="button" className="text-button" onClick={() => navigate(-1)}>Cancelar</button><button type="submit" className="button button-primary"><Send size={15} /> Compartilhar com a roda</button></div>
      </form>
      <div className="community-guideline"><ShieldCheck size={17} /><span><strong>Essa mesa é de todo mundo.</strong> Mantenha o respeito e deixe cada partida melhor que a última.</span></div>
    </div>
  );
}

function AuthPage({ register = false, onSubmit, startupError }) {
  const [fields, setFields] = useState({ nome: "", apelido: "", email: "", senha: "", cidade: "", estado: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  function update(name, value) {
    setFields((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      setError("Informe um e-mail válido.");
      return;
    }
    if (fields.senha.length < 8) {
      setError("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (register && (!fields.nome.trim() || !fields.apelido.trim())) {
      setError("Preencha seu nome e apelido de jogador.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSubmit(fields, register);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-visual"><Brand /><div className="auth-quote"><span className="auth-quote-suit">♣</span><span className="eyebrow">MAIS QUE UMA PARTIDA</span><h1>Boas cartas.<br />Melhores <em>histórias.</em></h1><p>A mesa é só o começo. Sua próxima dupla já está por aqui.</p><div className="auth-community"><span><strong>Uma comunidade de truco</strong><small>Conheça jogadores e compartilhe histórias.</small></span></div></div><div className="auth-card-art"><span>♠</span><span>♦</span></div><div className="auth-visual-footer">Uma comunidade feita de gente boa de mesa.</div></section>
      <main className="auth-form-panel"><button type="button" className="auth-back" onClick={() => navigate("/")}><ArrowDownLeft size={17} /> Voltar ao feed</button><div className="auth-form-wrap"><span className="eyebrow">{register ? "CHEGOU SUA VEZ" : "A MESA ESTAVA COM SAUDADE"}</span><h2>{register ? "Vem pra roda." : "Bom te ver de novo."}</h2><p>{register ? "Crie sua conta e encontre sua próxima dupla." : "Entre pra continuar de onde a partida parou."}</p>
        <form className="auth-form" onSubmit={submit} noValidate>
          {register && <><label>Seu nome<input value={fields.nome} onChange={(event) => update("nome", event.target.value)} placeholder="Como podemos te chamar?" required /></label><label>Apelido na mesa<input value={fields.apelido} onChange={(event) => update("apelido", event.target.value)} placeholder="ex: rainhadotruco" required /></label></>}
          <label>E-mail<input type="email" autoComplete="email" value={fields.email} onChange={(event) => update("email", event.target.value)} placeholder="voce@email.com" required /></label>
          {register && <div className="auth-location-fields"><label>Cidade<input value={fields.cidade} onChange={(event) => update("cidade", event.target.value)} placeholder="Sua cidade" /></label><label>Estado<input maxLength={2} value={fields.estado} onChange={(event) => update("estado", event.target.value.toUpperCase())} placeholder="UF" /></label></div>}
          <label>Senha<input type="password" autoComplete={register ? "new-password" : "current-password"} value={fields.senha} onChange={(event) => update("senha", event.target.value)} placeholder="Mínimo de 8 caracteres" required /></label>
          {(error || startupError) && <p className="form-error" role="alert">{error || startupError}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={busy || !isBackendEnabled}>{busy ? "Só um instante..." : register ? "Criar minha conta" : "Entrar na comunidade"} <ArrowRight size={17} /></button>
        </form>
        <div className="auth-switch">{register ? "Já tem conta?" : "Primeira vez por aqui?"} <Link to={register ? "/login" : "/cadastro"}>{register ? "Fazer login" : "Criar conta"}</Link></div>
      </div></main>
    </div>
  );
}

function EmptyState({ title, text, action }) {
  return <div className="empty-state"><span className="empty-suit">♠</span><h3>{title}</h3><p>{text}</p>{action}</div>;
}

export default App;
