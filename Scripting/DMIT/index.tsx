import {
  Button,
  Divider,
  HStack,
  Image,
  List,
  Navigation,
  NavigationStack,
  Script,
  Section,
  Spacer,
  Text,
  TextField,
  Widget,
    VStack,
    useState
  } from "scripting"
import {
  Product,
  getCachedProducts,
  getCookie,
  loadProducts,
  removeCookie,
  setCookie
} from "./dmit_data"

type PreviewFamily = "systemSmall" | "systemMedium" | "systemLarge"

type ActionStatus = {
  message: string
  tone: "info" | "success" | "error"
}

function buildParameterOptions(products: Product[]): Record<string, string> {
  return products.reduce<Record<string, string>>((result, product) => {
    const label: string = `${product.code} (#${product.id})`
    result[label] = String(product.id)
    return result
  }, {})
}
async function ensureProducts() {
  const cached: Product[] = getCachedProducts()
  if (cached.length > 0) return cached
  return loadProducts()
}

async function previewWidget(family: PreviewFamily) {
  const cookie: string | null = getCookie()
  if (!cookie) {
    return { ok: false, message: "缺少 Cookie，请先保存后再预览" }
  }

  const products: Product[] = await ensureProducts()
  if (products.length === 0) {
    return { ok: false, message: "未找到产品数据，请先刷新数据" }
  }

  const options: Record<string, string> = buildParameterOptions(products)
  const defaultOption: string = Object.keys(options)[0]

  await Widget.preview({
    family,
    parameters: { options, default: defaultOption }
  })

  return { ok: true, message: `已打开 ${family} 预览` }
}


function SettingsView() {
  const dismiss = Navigation.useDismiss()
  const initialCookie: string = getCookie() ?? ""
  const initialProducts: Product[] = getCachedProducts()
  const [cookieInput, setCookieInput] = useState(initialCookie)
  const [cachedCount, setCachedCount] = useState(initialProducts.length)
  const [status, setStatus] = useState<ActionStatus>({
    message: initialCookie ? "已读取当前保存的 Cookie" : "请粘贴 DMIT Cookie",
    tone: initialCookie ? "success" : "info"
  })

  const hasCookie: boolean = cookieInput.trim().length > 0
  const statusLabel: string = status.tone === "success"
    ? "成功"
    : status.tone === "error"
      ? "错误"
      : "提示"

  const handleSave = () => {
    const trimmedCookie: string = cookieInput.trim()
    if (!trimmedCookie) {
      setStatus({ message: "Cookie 不能为空", tone: "error" })
      return
    }

    const success: boolean = setCookie(trimmedCookie)
    if (success) {
      setStatus({ message: "Cookie 保存成功", tone: "success" })
      return
    }

    setStatus({ message: "Cookie 保存失败", tone: "error" })
  }

  const handleClear = () => {
    const success: boolean = removeCookie()
    setCookieInput("")
    if (success) {
      setStatus({ message: "Cookie 已清除", tone: "success" })
      return
    }

    setStatus({ message: "Cookie 清除失败", tone: "error" })
  }

  const handlePreview = async (family: PreviewFamily) => {
      setStatus({ message: `正在打开 ${family} 预览...`, tone: "info" })
      const result = await previewWidget(family)
      setCachedCount(getCachedProducts().length)
      setStatus({
        message: result.message,
        tone: result.ok ? "success" : "error"
      })
    }

    const handleCopyProductId = async (product: Product): Promise<void> => {
      try {
        await Pasteboard.setString(String(product.id))
        setStatus({
          message: `已复制 ${product.code} 的参数 ID：${product.id}`,
          tone: "success"
        })
      } catch (error: unknown) {
        setStatus({
          message: `复制失败：${String(error)}`,
          tone: "error"
        })
      }
    }
  return (
    <NavigationStack>
      <List
        navigationTitle="DMIT 设置"
        navigationBarTitleDisplayMode="inline"
        toolbar={{
          cancellationAction: <Button title="关闭" action={dismiss} />
        }}
      >
        <Section>


                  <HStack>
                    <Text>Cookie 状态</Text>
                    <Spacer />
                    <Text>{hasCookie ? "已填写" : "未填写"}</Text>
                  </HStack>

                </Section>

                <Section title="Cookie 配置">
                  <Text>请粘贴从 dmit.io 获取的完整 Cookie，保存后即可预览组件。</Text>
                  <TextField
                    title="DMIT Cookie"
                    value={cookieInput}
                    onChanged={setCookieInput}
                    prompt="格式 WHMCSP8D3Nbb7msEy=xxxxxxx"
                    axis="vertical"
                  />
                  <Button title="保存 Cookie" action={handleSave} />
                  <Button title="清除 Cookie" role="destructive" action={handleClear} />
                </Section>

                <Section title="组件预览">
                                  <Button title="预览组件" action={() => { void handlePreview("systemSmall") }} />
                                </Section>

                                <Section title="机器参数">
                                                  <Text>在系统小组件的“参数”里填写下面对应的 ID，即可固定显示对应机器。</Text>
                                                  {initialProducts.length === 0
                                                    ? <Text>暂无缓存机器，请先点击预览或确保 Cookie 有效。</Text>
                                                    : initialProducts.map((product: Product) => (
                                                      <HStack key={String(product.id)} spacing={8}>
                                                        <VStack alignment="leading" spacing={2}>
                                                          <Text>{product.code}</Text>
                                                          <Text font="caption2" foregroundStyle="rgba(60,60,67,0.72)">{String(product.id)}</Text>
                                                        </VStack>
                                                        <Spacer />
                                                        <Button
                                                          title="复制"
                                                          action={() => { void handleCopyProductId(product) }}
                                                        />
                                                      </HStack>
                                                    ))}
                                                </Section>
                        <Section title="当前状态">
          <HStack>
            <Text>状态</Text>
            <Spacer />
            <Text>{statusLabel}</Text>
          </HStack>
          <Text>{status.message}</Text>
        </Section>
      </List>
    </NavigationStack>
  )
}

async function main() {
  await Navigation.present(<SettingsView />)
  Script.exit()
}

void main()