"use client"

import { useState } from "react"

interface JsonViewerProps {
  data: Record<string, unknown>
}

interface JsonNodeProps {
  value: unknown
  indent: number
  isLast?: boolean
}

const toggleStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "#858585",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "inherit",
  padding: "0 2px",
  lineHeight: 1,
  userSelect: "none",
}

function JsonNode({ value, indent, isLast = true }: JsonNodeProps) {
  const [expanded, setExpanded] = useState(true)

  const pad = " ".repeat(indent * 2)
  const closePad = " ".repeat((indent - 1) * 2)
  const comma = isLast ? "" : ","

  if (value === null) {
    return <><span className="json-viewer__null">null</span>{comma}</>
  }

  if (typeof value === "boolean") {
    return <><span className="json-viewer__boolean">{value ? "true" : "false"}</span>{comma}</>
  }

  if (typeof value === "number") {
    return <><span className="json-viewer__number">{value}</span>{comma}</>
  }

  if (typeof value === "string") {
    return <><span className="json-viewer__string">&quot;{value}&quot;</span>{comma}</>
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return <>[]{comma}</>
    if (!expanded) {
      return (
        <>
          <button style={toggleStyle} onClick={() => setExpanded(true)}>▶</button>
          {" "}
          <span style={{ color: "#858585" }}>[{value.length} {value.length === 1 ? "item" : "itens"}]</span>
          {comma}
        </>
      )
    }
    return (
      <>
        <button style={toggleStyle} onClick={() => setExpanded(false)}>▼</button>
        {" ["}
        {"\n"}
        {value.map((item, i) => (
          <span key={i}>
            {pad}
            <JsonNode value={item} indent={indent + 1} isLast={i === value.length - 1} />
            {"\n"}
          </span>
        ))}
        {closePad}{"]"}{comma}
      </>
    )
  }

  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return <>{"{}"}{comma}</>
    if (!expanded) {
      return (
        <>
          <button style={toggleStyle} onClick={() => setExpanded(true)}>▶</button>
          {" "}
          <span style={{ color: "#858585" }}>{"{"}…{"}"} {entries.length} {entries.length === 1 ? "campo" : "campos"}</span>
          {comma}
        </>
      )
    }
    return (
      <>
        <button style={toggleStyle} onClick={() => setExpanded(false)}>▼</button>
        {" {"}
        {"\n"}
        {entries.map(([k, v], i) => (
          <span key={k}>
            {pad}
            <span className="json-viewer__key">&quot;{k}&quot;</span>
            {": "}
            <JsonNode value={v} indent={indent + 1} isLast={i === entries.length - 1} />
            {"\n"}
          </span>
        ))}
        {closePad}{"}"}{comma}
      </>
    )
  }

  return <>{String(value)}{comma}</>
}

export default function JsonViewer({ data }: JsonViewerProps) {
  return (
    <pre className="json-viewer">
      <JsonNode value={data} indent={1} isLast={true} />
    </pre>
  )
}
