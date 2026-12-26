"""Small Python AI service used by the WebDigest Next.js application."""

from __future__ import annotations

import ipaddress
import os
import re
import socket
from typing import Literal
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from langchain_community.document_loaders import WebBaseLoader
from langchain_core.documents import Document
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pydantic import BaseModel, Field

app = FastAPI(title="WebDigest AI service", version="1.0.0")
load_dotenv(".env.local")
MAX_HTML_BYTES = 3_000_000
NO_ANSWER = "I couldn't find that in your saved documents. Try rephrasing, or digest a source that covers it."
NOISE_SELECTORS = "script,style,noscript,svg,iframe,form,nav,footer,header,aside,button,input,select,textarea,figure figcaption,[role=navigation],[role=banner],[aria-hidden=true],.advert,.ads,.ad,.sidebar,.share,.social,.comments,.comment,.newsletter,.related,.cookie,.promo,.subscribe"


class ExtractRequest(BaseModel):
    url: str


class ExtractResponse(BaseModel):
    title: str
    author: str | None = None
    image: str | None = None
    publishedAt: str | None = None
    domain: str
    text: str
    method: Literal["beautifulsoup4", "webbaseloader"] = "beautifulsoup4"
    url: str


class SummaryRequest(BaseModel):
    title: str
    text: str
    length: Literal["brief", "standard", "detailed"] = "standard"
    style: Literal["executive", "student", "simple"] = "executive"


class SummaryResult(BaseModel):
    tldr: str
    bullets: list[str]
    takeaways: list[str]
    eli5: str
    questions: list[str]
    category: str = "General"
    keywords: list[str] = Field(default_factory=list)


class AnswerPassage(BaseModel):
    n: int
    title: str
    text: str


class AnswerRequest(BaseModel):
    question: str
    passages: list[AnswerPassage]
    history: list[dict[str, str]] = Field(default_factory=list)


class AnswerResult(BaseModel):
    text: str
    used: list[int]


def _assert_public_url(raw: str) -> str:
    value = raw if raw.lower().startswith(("http://", "https://")) else f"https://{raw}"
    parsed = urlparse(value)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise HTTPException(422, "Only valid http(s) URLs are supported.")
    host = parsed.hostname.lower().rstrip(".")
    if host == "localhost" or host.endswith((".local", ".internal")):
        raise HTTPException(422, "Private or local addresses are not allowed.")
    try:
        addresses = [ipaddress.ip_address(host)] if _is_ip(host) else [ipaddress.ip_address(x[4][0]) for x in socket.getaddrinfo(host, None)]
    except (OSError, ValueError):
        raise HTTPException(422, "Could not resolve the requested domain.") from None
    if any(not address.is_global for address in addresses):
        raise HTTPException(422, "Private or local addresses are not allowed.")
    return value


def _is_ip(host: str) -> bool:
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return False


def _request_html(url: str) -> tuple[str, str]:
    """Fetch with bounded bytes and revalidate every redirect target."""
    current = url
    for _ in range(6):
        current = _assert_public_url(current)
        try:
            response = requests.get(
                current,
                headers={"User-Agent": "WebDigestAI/1.0", "Accept": "text/html,application/xhtml+xml"},
                timeout=15,
                stream=True,
                allow_redirects=False,
            )
        except requests.RequestException as exc:
            raise HTTPException(422, f"Could not fetch page: {exc}") from exc
        if response.is_redirect:
            location = response.headers.get("location")
            response.close()
            if not location:
                raise HTTPException(422, "The page returned an invalid redirect.")
            current = requests.compat.urljoin(current, location)
            continue
        if not response.ok:
            response.close()
            raise HTTPException(422, f"The site responded with HTTP {response.status_code}.")
        content_type = response.headers.get("content-type", "")
        if content_type and not any(kind in content_type.lower() for kind in ("html", "xml", "text")):
            response.close()
            raise HTTPException(422, "This URL is not an HTML page.")
        data = bytearray()
        for block in response.iter_content(64 * 1024):
            data.extend(block)
            if len(data) > MAX_HTML_BYTES:
                response.close()
                raise HTTPException(413, "The page is larger than the 3 MB extraction limit.")
        response.close()
        return data.decode(response.encoding or "utf-8", errors="replace"), current
    raise HTTPException(422, "The page redirected too many times.")


def _extract_html(html: str) -> tuple[str, dict[str, str]]:
    soup = BeautifulSoup(html, "html.parser")
    def meta(selector: str, attr: str = "content") -> str:
        node = soup.select_one(selector)
        if not node:
            return ""
        return str(node.get(attr) or node.get_text(" ", strip=True))

    metadata = {
        "title": meta('meta[property="og:title"]') or meta('meta[name="twitter:title"]') or meta("h1") or meta("title"),
        "author": meta('meta[name="author"]') or meta('meta[property="article:author"]') or meta('[rel="author"]'),
        "image": meta('meta[property="og:image"]') or meta('meta[name="twitter:image"]'),
        "published": meta('meta[property="article:published_time"]') or meta("time[datetime]", "datetime"),
    }
    for node in soup.select(NOISE_SELECTORS):
        node.decompose()
    text = "\n\n".join(
        node.get_text(" ", strip=True)
        for node in soup.select("h1,h2,h3,h4,p,li,blockquote")
        if len(node.get_text(" ", strip=True)) >= 30
    )
    return text[:80000], {k: v.strip() for k, v in metadata.items()}


def _model() -> ChatGoogleGenerativeAI:
    if not os.getenv("GEMINI_API_KEY") and not os.getenv("GOOGLE_API_KEY"):
        raise HTTPException(503, "Set GEMINI_API_KEY to enable the LangChain Gemini service.")
    return ChatGoogleGenerativeAI(
        model=os.getenv("GEMINI_MODEL", "gemini-4-hydrogen"),
        google_api_key=os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"),
        temperature=0.2,
        timeout=60,
        max_retries=2,
    )


@app.get("/health")
def health() -> dict[str, object]:
    return {"ok": True, "geminiConfigured": bool(os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"))}


@app.post("/extract", response_model=ExtractResponse)
def extract(req: ExtractRequest) -> ExtractResponse:
    url = _assert_public_url(req.url)
    html, final_url = _request_html(url)
    text, metadata = _extract_html(html)
    # Use LangChain's WebBaseLoader for the fallback path on pages whose HTML
    # has no useful article structure. Redirects remain disabled in the loader.
    method: Literal["beautifulsoup4", "webbaseloader"] = "beautifulsoup4"
    if len(text) < 400:
        try:
            loaded = WebBaseLoader(
                web_paths=(final_url,),
                requests_kwargs={"timeout": 15, "allow_redirects": False},
                raise_for_status=True,
                bs_get_text_kwargs={"separator": "\n"},
            ).load()
            if loaded and len(loaded[0].page_content) > len(text):
                text = loaded[0].page_content[:80000]
                method = "webbaseloader"
        except Exception:
            pass
    if len(text.split()) < 60:
        raise HTTPException(422, "Could not find enough readable article text. Try pasting the text instead.")
    domain = urlparse(final_url).hostname or ""
    title = metadata.get("title") or domain
    return ExtractResponse(
        title=title[:220],
        author=metadata.get("author") or None,
        image=metadata.get("image") or None,
        publishedAt=metadata.get("published") or None,
        domain=domain.removeprefix("www."),
        text=text,
        method=method,
        url=final_url,
    )


@app.post("/summarize", response_model=SummaryResult)
def summarize(req: SummaryRequest) -> SummaryResult:
    counts = {"brief": (3, 2), "standard": (5, 3), "detailed": (8, 4)}
    bullets, takeaways = counts[req.length]
    styles = {
        "executive": "Write for a busy executive: decisive, concrete, and implications first.",
        "student": "Explain terms briefly and highlight cause and effect.",
        "simple": "Use plain language and avoid jargon.",
    }
    prompt = ChatPromptTemplate.from_messages([
        ("system", "You are WebDigest AI, a precise research assistant. Use only facts in the article. Never invent numbers."),
        ("human", "Summarize the article. {style}\nReturn a faithful structured result with a 1-2 sentence tldr, exactly {bullet_count} concise bullets, {takeaway_count} practical takeaways, a two-sentence ELI5, four useful questions, one category, and eight keywords.\n\nTITLE: {title}\nARTICLE:\n{text}"),
    ])
    chain = prompt | _model().with_structured_output(SummaryResult)
    try:
        return chain.invoke({
            "style": styles[req.style],
            "bullet_count": bullets,
            "takeaway_count": takeaways,
            "title": req.title[:220],
            "text": req.text[:28000],
        })
    except Exception as exc:
        raise HTTPException(502, f"Gemini summary failed: {exc}") from exc


@app.post("/answer", response_model=AnswerResult)
def answer(req: AnswerRequest) -> AnswerResult:
    if not req.passages:
        return AnswerResult(text=NO_ANSWER, used=[])
    # LangChain's splitter is also used by the Python pipeline. The Next.js
    # database remains the source of truth for chunks and citations.
    splitter = RecursiveCharacterTextSplitter(chunk_size=1200, chunk_overlap=120)
    context: list[str] = []
    valid = {p.n for p in req.passages}
    for passage in req.passages:
        split = splitter.split_documents([Document(page_content=passage.text, metadata={"title": passage.title})])
        context.append(f"[{passage.n}] {passage.title}\n" + "\n".join(d.page_content for d in split[:2]))
    history = "\n".join(
        f"{m.get('role', 'user')}: {m.get('content', '')[:400]}" for m in req.history[-4:]
    )
    prompt = ChatPromptTemplate.from_messages([
        ("system", "Answer only from supplied passages. Cite every factual claim as [n]. If the answer is absent, return exactly this sentence: " + NO_ANSWER),
        ("human", "Conversation:\n{history}\n\nPASSAGES:\n{context}\n\nQUESTION: {question}\nAnswer in at most six sentences."),
    ])
    try:
        result = (prompt | _model()).invoke({
            "history": history,
            "context": "\n\n".join(context),
            "question": req.question[:600],
        })
        text = str(result.content).strip()
        used = sorted({int(n) for n in re.findall(r"\[(\d+)\]", text) if int(n) in valid})
        return AnswerResult(text=text, used=used)
    except Exception as exc:
        raise HTTPException(502, f"Gemini answer failed: {exc}") from exc
