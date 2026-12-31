import { fetch } from "scripting"

const SCRIPT_NAME: string = "DMIT"
const COOKIE_KEY: string = `${SCRIPT_NAME}_cookie`
const PRODUCTS_CACHE_KEY: string = `${SCRIPT_NAME}_products_cache`

export type Product = {
  id: number
  name: string
  code: string
}

export type ProductDetail = {
  hostname?: string
  dedicatedip?: string
  bwusage: number
  bwlimit: number
  bwusage_in?: number
  bwusage_out?: number
  regdate?: string
  nextinvoicedate?: string
}

export type VmDetail = {
  status?: string
  uptime?: number
  maxmem?: number
  mem?: number
}

export type ChartDataset = {
  data: number[]
}

export type ChartGroup = {
  datasets: ChartDataset[]
}

export type GraphData = {
  cpu?: ChartGroup
  mem?: ChartGroup
  net?: ChartGroup
}

type ApiEnvelope<T> = {
  result?: string
  success?: T
  error?: string
}

type ProductsCache = {
  data: Product[]
}

export const getCookie = (): string | null => {
  return Keychain.contains(COOKIE_KEY) ? Keychain.get(COOKIE_KEY) : null
}

export const setCookie = (cookie: string): boolean => {
  return Keychain.set(COOKIE_KEY, cookie)
}

export const removeCookie = (): boolean => {
  return Keychain.remove(COOKIE_KEY)
}

export const getCachedProducts = (): Product[] => {
  const cached: ProductsCache | null = Storage.get(PRODUCTS_CACHE_KEY) as ProductsCache | null
  return cached?.data?.length ? cached.data : []
}

export const setCachedProducts = (products: Product[]): boolean => {
  return Storage.set(PRODUCTS_CACHE_KEY, { data: products })
}

export const formatMB = (mb: number): string => {
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(1)} GB`
  }
  return `${mb.toFixed(1)} MB`
}

export const formatUptime = (seconds: number): { days: number; hours: number; mins: number } => {
  const days: number = Math.floor(seconds / 86400)
  const hours: number = Math.floor((seconds % 86400) / 3600)
  const mins: number = Math.floor((seconds % 3600) / 60)
  return { days, hours, mins }
}

export const parseWidgetParameterIndex = (parameter: string | null | undefined): number | null => {
  if (!parameter) {
    return null
  }

  const parsed: number = Number.parseInt(parameter.trim(), 10)
  if (Number.isNaN(parsed) || parsed <= 0) {
    return null
  }

  return parsed - 1
}

export const findProductByParameter = (products: Product[], parameter: string | null | undefined): Product | null => {
  if (products.length === 0) {
    return null
  }

  const trimmedParameter: string = parameter?.trim() ?? ""
  if (!trimmedParameter) {
    return products[0] ?? null
  }

  const matchedById: Product | undefined = products.find((product: Product) => String(product.id) === trimmedParameter)
  if (matchedById) {
    return matchedById
  }

  const preferredIndex: number | null = parseWidgetParameterIndex(trimmedParameter)
  if (preferredIndex == null) {
    return products[0] ?? null
  }

  const startIndex: number = Math.min(Math.max(preferredIndex, 0), products.length - 1)

  for (let i: number = startIndex; i >= 0; i -= 1) {
    const product: Product | undefined = products[i]
    if (product) {
      return product
    }
  }

  for (let i: number = startIndex + 1; i < products.length; i += 1) {
    const product: Product | undefined = products[i]
    if (product) {
      return product
    }
  }

  return products[0] ?? null
}
const cleanText = (value: string): string => {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/ /g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export const parseProductsFromHtml = (htmlContent: string): Product[] => {
  const products: Product[] = []
  const rowRegex: RegExp = /<li[^>]*class="[^"]*\bproducts-item\b[^"]*"[^>]*products_id="(\d+)"[^>]*>[\s\S]*?<\/li>/g

  let rowMatch: RegExpExecArray | null = rowRegex.exec(htmlContent)
  while (rowMatch !== null) {
    const rowHtml: string = rowMatch[0]
    const id: number = Number.parseInt(rowMatch[1], 10)

    const nameMatch: RegExpMatchArray | null = rowHtml.match(/<div class="products-title-text">([\s\S]*?)<\/div>/)
    const name: string = nameMatch ? cleanText(nameMatch[1]) : ""

    const domainMatch: RegExpMatchArray | null = rowHtml.match(/<div class="products-domain">([\s\S]*?)<\/div>/)
    let code: string = ""
    if (domainMatch) {
      const domainText: string = cleanText(domainMatch[1])
      code = domainText.split(" - ")[0]?.trim() ?? ""
    }

    if (!code) {
      const fallbackCodeMatch: RegExpMatchArray | null = rowHtml.match(/products-name="([^"]+)"/)
      code = fallbackCodeMatch?.[1]?.trim() ?? ""
    }

    if (name && code && !Number.isNaN(id)) {
      products.push({ id, name, code })
    }

    rowMatch = rowRegex.exec(htmlContent)
  }

  return products
}

const safeLoadJson = async (response: { text: () => unknown }) => {
  const text: string = String(await response.text())
  try {
    return JSON.parse(text)
  } catch (error: unknown) {
    throw new Error("服务器返回了非 JSON 数据，可能被 Cloudflare 拦截")
  }
}

const createCookieHeaders = (): Record<string, string> => {
  const cookie: string | null = getCookie()
  if (!cookie) {
    throw new Error("未找到 Cookie")
  }

  return {
    Cookie: cookie
  }
}

export const loadProducts = async () => {
  try {
    const response = await fetch("https://www.dmit.io/clientarea.php?action=services", {
      headers: createCookieHeaders(),
      timeout: 20,
      debugLabel: "loadProducts"
    })

    const htmlContent: string = await response.text()
    const products: Product[] = parseProductsFromHtml(htmlContent)
    if (products.length > 0) {
      setCachedProducts(products)
      return products
    }

    return getCachedProducts()
  } catch (error: unknown) {
    console.log(String(error))
    return getCachedProducts()
  }
}

export const loadProductDetailStandard = async (id: string) => {
  const response = await fetch(
    `https://www.dmit.io/clientarea.php?action=productdetails&id=${id}&json=1&pure=1&page=standard&subaction=whmcsdetail`,
    {
      method: "GET",
      headers: createCookieHeaders(),
      timeout: 20,
      debugLabel: `loadProductDetail:${id}`
    }
  )

  const result: ApiEnvelope<ProductDetail> = await safeLoadJson(response) as ApiEnvelope<ProductDetail>
    if (result.result === "success" && result.success) {
      return result.success
    }

  throw new Error(result.error || "未知错误")
}

export const loadVmDetails = async (id: string) => {
  try {
    const response = await fetch(
      `https://www.dmit.io/clientarea.php?action=productdetails&id=${id}&json=1&pure=1&page=home&subaction=detailsVM`,
      {
        method: "GET",
        headers: createCookieHeaders(),
        timeout: 20,
        debugLabel: `loadVmDetails:${id}`
      }
    )

    const result: ApiEnvelope<VmDetail> = await safeLoadJson(response) as ApiEnvelope<VmDetail>
        if (result.result === "success" && result.success) {
          return result.success
        }

    return null
  } catch (error: unknown) {
    console.log(String(error))
    return null
  }
}

export const loadAllGraphData = async (id: string) => {
  try {
    const response = await fetch(
      `https://www.dmit.io/clientarea.php?action=productdetails&id=${id}&json=1&pure=1&page=graph&subaction=charts`,
      {
        method: "POST",
        headers: {
          ...createCookieHeaders(),
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: "data%5Btimeframe%5D=hour",
        timeout: 20,
        debugLabel: `loadAllGraphData:${id}`
      }
    )

    const result: ApiEnvelope<GraphData> = await safeLoadJson(response) as ApiEnvelope<GraphData>
        if (result.result === "success" && result.success) {
          return result.success
        }

    return {}
  } catch (error: unknown) {
    console.log(String(error))
    return {}
  }
}

export const getDaysUntilReset = (regdate: string | undefined): number | null => {
  if (!regdate) {
    return null
  }

  const regDate: Date = new Date(regdate)
  if (Number.isNaN(regDate.getTime())) {
    return null
  }

  const now: Date = new Date()
  const regDay: number = regDate.getDate()
  const lastReset: Date = new Date(now.getFullYear(), now.getMonth(), regDay)

  if (lastReset.getTime() > now.getTime()) {
    lastReset.setMonth(lastReset.getMonth() - 1)
  }

  const nextReset: Date = new Date(lastReset)
  nextReset.setMonth(nextReset.getMonth() + 1)

  return Math.ceil((nextReset.getTime() - now.getTime()) / 86400000)
}

export const getDailyAverageUsageMb = (regdate: string | undefined, bwusage: number): number | null => {
  if (!regdate) {
    return null
  }

  const regDate: Date = new Date(regdate)
  if (Number.isNaN(regDate.getTime())) {
    return null
  }

  const now: Date = new Date()
  const regDay: number = regDate.getDate()
  const lastReset: Date = new Date(now.getFullYear(), now.getMonth(), regDay)

  if (lastReset.getTime() > now.getTime()) {
    lastReset.setMonth(lastReset.getMonth() - 1)
  }

  const daysSinceReset: number = Math.max(1, Math.floor((now.getTime() - lastReset.getTime()) / 86400000))
  return bwusage / daysSinceReset
}

export const getDaysUntilInvoice = (nextInvoiceDate: string | undefined): number | null => {
  if (!nextInvoiceDate) {
    return null
  }

  const invoiceDate: Date = new Date(nextInvoiceDate)
  if (Number.isNaN(invoiceDate.getTime())) {
    return null
  }

  return Math.ceil((invoiceDate.getTime() - Date.now()) / 86400000)
}

export const formatSpeed = (value: number): string => {
  if (value >= 1024 * 1024) {
    return `${(value / 1024 / 1024).toFixed(1)}M/s`
  }

  if (value >= 1024) {
    return `${(value / 1024).toFixed(0)}K/s`
  }

  return `${value.toFixed(0)}B/s`
}