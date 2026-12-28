"use client";
import {
  ArrowBendUpLeft,
  ArrowDown,
  Check,
  Checks,
  ChatCircleDots,
  DotsThree,
  MagnifyingGlass,
  PaperPlaneRight,
  PencilSimple,
  Trash,
  X,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import "./chat.css";

type Message = {
  id: string;
  own: boolean;
  author: string;
  text: string;
  deleted: boolean;
  createdAt: string;
  edited: boolean;
  reply: { author: string; text: string } | null;
  reactions: { emoji: string; own: boolean }[];
  delivered: number;
  read: number;
};
type Chat = { messages: Message[]; typing: string[]; unread: number; more: boolean };
type RoomMessage = Pick<Message, "id" | "own" | "author" | "text"> & { time: string };
const reactions = [
  ["👍", "Нравится"],
  ["❤️", "Сердце"],
  ["😂", "Смешно"],
  ["🎉", "Поздравляю"],
  ["🔥", "Огонь"],
];
const empty: Chat = { messages: [], typing: [], unread: 0, more: false };
const time = new Intl.DateTimeFormat("ru", { hour: "2-digit", minute: "2-digit" });
function dateLabel(value: string) {
  const date = new Date(value),
    today = new Date();
  if (date.toDateString() === today.toDateString()) return "Сегодня";
  today.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Вчера";
  return date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
}

export default function TeamChat({ admin, roomId }: { admin: boolean; roomId?: string }) {
  const endpoint = roomId ? "/api/backstage/room-chat?room=" + encodeURIComponent(roomId) : "/api/backstage/chat";
  const [chat, setChat] = useState<Chat>(empty),
    [online, setOnline] = useState<boolean | null>(null);
  const [text, setText] = useState(""),
    [query, setQuery] = useState(""),
    [search, setSearch] = useState(false);
  const [context, setContext] = useState<{ id: string; edit: boolean } | null>(null);
  const [selected, setSelected] = useState(""),
    [error, setError] = useState("");
  const [busy, setBusy] = useState(false),
    [older, setOlder] = useState(false),
    [jump, setJump] = useState(false);
  const list = useRef<HTMLDivElement>(null),
    input = useRef<HTMLTextAreaElement>(null),
    menu = useRef<HTMLDialogElement>(null);
  const savedDraft = useRef(""),
    pending = useRef<string | null>(null),
    lastTyping = useRef(0);
  const delivered = useRef(new Set<string>()),
    read = useRef(new Set<string>());
  const pages = useRef(1),
    version = useRef(0),
    loading = useRef(false),
    stick = useRef(true);
  const anchor = useRef<number | null>(null);
  const chosen = chat.messages.find((m) => m.id === selected),
    target = chat.messages.find((m) => m.id === context?.id && !m.deleted);
  const editing = !!context?.edit;
  const term = query.trim().toLowerCase();
  const rows = term
    ? chat.messages.filter((m) => (m.author + " " + m.text).toLowerCase().includes(term))
    : chat.messages;

  const request = useCallback(
    async (data: object) => {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw Error((await response.json()).error || "Ошибка связи");
    },
    [endpoint],
  );
  const refresh = useCallback(
    async (earlier = false) => {
      const serial = ++version.current;
      loading.current = true;
      if (earlier) setOlder(true);
      try {
        let next: Chat = empty;
        for (let i = 0; i < pages.current + Number(earlier); i++) {
          const url = i ? endpoint + "?before=" + encodeURIComponent(next.messages[0].id) : endpoint;
          const r = await fetch(url, { cache: "no-store" });
          if (serial !== version.current) return;
          if (r.status === 401 || r.status === 403) {
            window.location.assign("/backstage");
            return;
          }
          if (!r.ok) throw Error();
          const page = await r.json();
          if (roomId) {
            next = {
              ...empty,
              messages: page.messages.map((m: RoomMessage) => ({
                ...m,
                createdAt: m.time,
                deleted: false,
                reactions: [],
                reply: null,
                edited: false,
                delivered: 0,
                read: 0,
              })),
            };
            break;
          }
          next = i ? { ...next, messages: [...page.messages, ...next.messages], more: page.more } : page;
          if (!next.more) break;
        }
        if (serial !== version.current) return;
        if (earlier) {
          pages.current++;
          anchor.current = (list.current?.scrollHeight ?? 0) - (list.current?.scrollTop ?? 0);
        }
        setChat(next);
        setOnline(true);
        if (!roomId) {
          const ids = next.messages
            .filter((m) => !m.deleted && !m.own && !delivered.current.has(m.id))
            .map((m) => m.id);
          for (let i = 0; i < ids.length; i += 100) {
            const batch = ids.slice(i, i + 100);
            void request({ action: "receipt", ids: batch, read: false })
              .then(() => batch.forEach((id) => delivered.current.add(id)))
              .catch(() => {});
          }
        }
      } catch {
        if (serial === version.current) setOnline(false);
      } finally {
        if (serial === version.current) {
          loading.current = false;
          setOlder(false);
        }
      }
    },
    [request, endpoint, roomId],
  );

  useEffect(() => {
    void refresh();
    const poll = () => {
      if (!document.hidden && !loading.current) void refresh();
    };
    const timer = setInterval(poll, roomId ? 3500 : 2500);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      version.current++;
      document.removeEventListener("visibilitychange", poll);
    };
  }, [refresh, roomId]);
  const bottom = () => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
    stick.current = true;
    setJump(false);
  };
  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    if (anchor.current !== null) {
      root.scrollTop = root.scrollHeight - anchor.current;
      anchor.current = null;
    } else if (stick.current) root.scrollTop = root.scrollHeight;
  }, [chat, term, context]);
  useLayoutEffect(() => {
    const field = input.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = field.scrollHeight + "px";
    if (stick.current && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [text]);
  const ids = rows
    .filter((m) => !m.deleted && !m.own)
    .map((m) => m.id)
    .join(",");
  useEffect(() => {
    const root = list.current;
    if (!root || roomId || !ids) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (document.hidden) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .map((e) => (e.target as HTMLElement).dataset.unread!)
          .filter((id) => id && !read.current.has(id));
        if (visible.length)
          void request({ action: "receipt", ids: visible, read: true })
            .then(() => visible.forEach((id) => read.current.add(id)))
            .catch(() => {});
      },
      { root, threshold: 0.1 },
    );
    const observe = () =>
      root.querySelectorAll("[data-unread]").forEach((el) => {
        observer.unobserve(el);
        observer.observe(el);
      });
    observe();
    document.addEventListener("visibilitychange", observe);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", observe);
    };
  }, [ids, roomId, request]);

  function cancel() {
    if (editing) setText(savedDraft.current);
    setContext(null);
    pending.current = null;
  }
  function compose(m: Message, edit: boolean) {
    menu.current?.close();
    pending.current = null;
    if (!editing) savedDraft.current = text;
    setText(edit ? m.text : editing ? savedDraft.current : text);
    setContext({ id: m.id, edit });
    input.current?.focus();
  }
  async function perform(data: object, success?: () => void) {
    if (busy) return;
    setBusy(true);
    setError("");
    menu.current?.close();
    try {
      await request(data);
      success?.();
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось выполнить действие. Повторите попытку.");
    } finally {
      setBusy(false);
    }
  }
  function send() {
    if (!text.trim() || busy || (context && !target)) return;
    pending.current ??= crypto.randomUUID();
    const data = editing
      ? { action: "edit", id: context!.id, text }
      : { action: "send", text, clientId: pending.current, replyToId: target?.id ?? null };
    void perform(data, () => {
      if (!editing) {
        setText("");
        setSearch(false);
        setQuery("");
        bottom();
      }
      cancel();
    });
  }
  function remove(m: Message) {
    if (
      !confirm(
        m.deleted
          ? "Убрать пометку об удалении у всех?"
          : roomId
            ? "Удалить сообщение у всех?"
            : "Удалить сообщение у всех? Пометку об удалении можно будет убрать.",
      )
    )
      return;
    void perform({ action: m.deleted ? "removeNotice" : "delete", id: m.id }, () => {
      if (context?.id === m.id) cancel();
    });
  }
  function react(m: Message, emoji: string) {
    void perform({
      action: "react",
      id: m.id,
      emoji,
      active: !m.reactions.some((r) => r.emoji === emoji && r.own),
    });
  }
  function closeSearch() {
    setSearch(false);
    setQuery("");
    bottom();
  }
  const title = roomId ? "Чат комнаты" : "Чат команды";
  const Heading = roomId ? "h2" : "h1";
  return (
    <section className="conversation" aria-label={title}>
      <header className="cv-header">
        <span className="cv-mark">
          <ChatCircleDots weight="duotone" />
        </span>
        <div>
          <Heading>{title}</Heading>
          <small role="status" data-online={online}>
            {online === false
              ? "Переподключение…"
              : online === null
                ? "Подключение…"
                : chat.typing.length
                  ? chat.typing.join(", ") + (chat.typing.length === 1 ? " печатает…" : " печатают…")
                  : chat.unread
                    ? "Непрочитанных · " + chat.unread
                    : roomId
                      ? "Участники комнаты"
                      : "Вся команда"}
          </small>
        </div>
        <button
          className="cv-icon"
          aria-label={search ? "Закрыть поиск" : "Поиск по сообщениям"}
          onClick={() => (search ? closeSearch() : setSearch(true))}
        >
          {search ? <X /> : <MagnifyingGlass />}
        </button>
      </header>
      {search && (
        <div className="cv-search">
          <input
            type="search"
            autoFocus
            aria-label="Поиск по сообщениям"
            placeholder="Имя или текст сообщения"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              stick.current = true;
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") closeSearch();
            }}
          />
          <small>{rows.length}</small>
        </div>
      )}
      <div className="cv-stream">
        <div
          ref={list}
          role="log"
          aria-label="Сообщения"
          className="cv-list"
          onScroll={(e) => {
            const el = e.currentTarget;
            stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
            setJump(!stick.current);
          }}
        >
          {chat.more && (
            <button className="cv-older" disabled={older} onClick={() => void refresh(true)}>
              {older ? "Загрузка…" : "Загрузить предыдущие"}
            </button>
          )}
          {!rows.length && (
            <div className="cv-empty">
              <ChatCircleDots weight="duotone" />
              <strong>
                {online === null
                  ? "Загрузка…"
                  : online === false
                    ? "Нет связи с чатом"
                    : term
                      ? "Ничего не найдено"
                      : "Здесь пока тихо"}
              </strong>
              {online && !term && (
                <span>{roomId ? "Напишите участникам комнаты" : "Начните разговор с командой"}</span>
              )}
            </div>
          )}
          {rows.map((m, i) => {
            const prev = rows[i - 1],
              date = dateLabel(m.createdAt),
              newDay = !prev || dateLabel(prev.createdAt) !== date;
            const grouped =
              !newDay &&
              !prev.deleted &&
              !m.deleted &&
              prev.author === m.author &&
              prev.own === m.own &&
              Date.parse(m.createdAt) - Date.parse(prev.createdAt) < 300000;
            const receipt = m.read
              ? "Прочитали · " + m.read
              : m.delivered
                ? "Доставлено · " + m.delivered
                : "Отправлено";
            return (
              <div
                key={m.id}
                className="cv-row"
                data-own={m.own}
                data-grouped={grouped}
                data-unread={!m.own && !m.deleted ? m.id : undefined}
              >
                {newDay && (
                  <div className="cv-day">
                    <span>{date}</span>
                  </div>
                )}
                <div className="cv-line">
                  {!m.own && (
                    <span
                      className="cv-avatar"
                      aria-hidden="true"
                      style={{
                        backgroundColor: ["#604684", "#355a7e", "#83506d", "#286968", "#6c5735"][
                          m.author.charCodeAt(0) % 5
                        ],
                      }}
                    >
                      {m.author.trim().slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <article className="cv-bubble" data-deleted={m.deleted}>
                    {!m.own && !grouped && <strong className="cv-name">{m.author}</strong>}
                    {m.reply && !m.deleted && (
                      <blockquote>
                        <strong>{m.reply.author}</strong>
                        {m.reply.text.slice(0, 180)}
                      </blockquote>
                    )}
                    <div className="cv-line-content">
                      {m.deleted ? <em>Сообщение удалено</em> : <p>{m.text}</p>}
                      <span className="cv-meta">
                        {m.edited && !m.deleted && <span>изм.</span>}
                        <time dateTime={m.createdAt}>{time.format(new Date(m.createdAt))}</time>
                        {m.own && !m.deleted && !roomId && (
                          <span
                            role="img"
                            aria-label={receipt}
                            title={receipt}
                            className={m.read ? "cv-read" : ""}
                          >
                            {m.delivered ? <Checks weight="bold" /> : <Check weight="bold" />}
                          </span>
                        )}
                        {m.deleted
                          ? (m.own || admin) && (
                              <button
                                aria-label="Убрать пометку"
                                title="Убрать пометку"
                                disabled={busy}
                                onClick={() => remove(m)}
                              >
                                <X />
                              </button>
                            )
                          : (!roomId || m.own || admin) && (
                              <button
                                aria-label="Действия с сообщением"
                                disabled={busy}
                                onClick={() => {
                                  setSelected(m.id);
                                  menu.current?.showModal();
                                }}
                              >
                                <DotsThree weight="bold" />
                              </button>
                            )}
                      </span>
                    </div>
                    {!!m.reactions.length && !m.deleted && (
                      <div className="cv-badges">
                        {reactions.map(([emoji, label]) => {
                          const matches = m.reactions.filter((r) => r.emoji === emoji);
                          return matches.length ? (
                            <button
                              key={emoji}
                              aria-label={label}
                              aria-pressed={matches.some((r) => r.own)}
                              onClick={() => react(m, emoji)}
                            >
                              {emoji} {matches.length}
                            </button>
                          ) : null;
                        })}
                      </div>
                    )}
                  </article>
                </div>
              </div>
            );
          })}
        </div>
        {jump && (
          <button className="cv-jump cv-icon" aria-label="К последним сообщениям" onClick={bottom}>
            <ArrowDown />
          </button>
        )}
      </div>
      <div className="cv-footer">
        {context && (
          <div className="cv-context">
            <div>
              <strong>
                {!target ? "Сообщение недоступно" : editing ? "Редактирование" : "Ответ · " + target.author}
              </strong>
              <span>{target?.text}</span>
            </div>
            <button className="cv-icon" aria-label="Отменить" onClick={cancel}>
              <X />
            </button>
          </div>
        )}
        {error && <div role="alert">{error}</div>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <textarea
            ref={input}
            rows={1}
            aria-label="Сообщение"
            placeholder={roomId ? "Сообщение в комнату…" : "Сообщение команде…"}
            readOnly={busy}
            value={text}
            maxLength={2000}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                !window.matchMedia("(pointer:coarse)").matches
              ) {
                e.preventDefault();
                send();
              }
            }}
            onChange={(e) => {
              setText(e.target.value);
              pending.current = null;
              if (!roomId && (Date.now() - lastTyping.current > 2500 || !e.target.value)) {
                lastTyping.current = Date.now();
                void request({ action: "typing", active: !!e.target.value.trim() }).catch(() => {});
              }
            }}
          />
          <button
            type="submit"
            className="cv-send"
            title={editing ? "Сохранить" : "Отправить"}
            aria-label={editing ? "Сохранить" : "Отправить"}
            disabled={busy || !text.trim() || (!!context && !target)}
          >
            {editing ? <Check weight="bold" /> : <PaperPlaneRight weight="fill" />}
          </button>
        </form>
      </div>
      <dialog
        className="cv-menu"
        aria-label="Действия с сообщением"
        ref={menu}
        onClick={(e) => {
          if (e.target === menu.current) menu.current.close();
        }}
        onClose={() => setSelected("")}
      >
        <div>
          <div className="cv-context">
            <div>
              <strong>{chosen?.author}</strong>
              <span>{chosen && !chosen.deleted ? chosen.text : "Сообщение недоступно"}</span>
            </div>
            <button className="cv-icon" aria-label="Закрыть" onClick={() => menu.current?.close()}>
              <X />
            </button>
          </div>
          {chosen && !chosen.deleted && (
            <>
              {!roomId && (
                <>
                  <div className="cv-reactions">
                    {reactions.map(([emoji, label]) => (
                      <button
                        type="button"
                        key={emoji}
                        title={label}
                        aria-label={label}
                        aria-pressed={chosen.reactions.some((r) => r.emoji === emoji && r.own)}
                        onClick={() => react(chosen, emoji)}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => compose(chosen, false)}>
                    <ArrowBendUpLeft />
                    Ответить
                  </button>
                  {chosen.own && (
                    <button onClick={() => compose(chosen, true)}>
                      <PencilSimple />
                      Изменить
                    </button>
                  )}
                </>
              )}
              {(chosen.own || admin) && (
                <button className="cv-danger" onClick={() => remove(chosen)}>
                  <Trash />
                  Удалить
                </button>
              )}
            </>
          )}
        </div>
      </dialog>
    </section>
  );
}
