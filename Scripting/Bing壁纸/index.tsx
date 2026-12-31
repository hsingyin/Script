import { Navigation, Script } from 'scripting'
import BingWallpaperPage from './BingWallpaperPage'

/**
 * 主入口：打开设置页，关闭后结束实例
 */
const run = async (): Promise<void> => {
  await Navigation.present({
    element: <BingWallpaperPage />,
    modalPresentationStyle: 'pageSheet',
  })
  Script.exit()
}

run()
