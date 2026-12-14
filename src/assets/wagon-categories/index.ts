import covered from './covered.png'
import grain from './grain.png'
import insulated from './insulated.png'
import open from './open.png'
import platform from './platform.png'

export const wagonCategoryCards = [
  {
    id: 'covered-wagon', title: 'Крытые вагоны', count: '1500+', image: covered,
    models: '13-2116-01, 13-1223, 13-4117, 13-9744-06, 13-9924, 13-469-07',
  },
  {
    id: 'grain-wagon', title: 'Зерновозы', count: '500+', image: grain,
    models: '19-9567, 19-6869, 19-6870, 19-9549, 19-9549-01',
  },
  {
    id: 'open-wagon', title: 'Полувагоны', count: '400+', image: open,
    models: '12-119, 12-132, 12-141, 12-296, 12-1303-01, 12-9766',
  },
  {
    id: 'flat-wagon', title: 'Платформы', count: '200+', image: platform,
    models: '13-2116-01, 13-1223, 13-4117, 13-9744-06, 13-9924, 13-469-07',
  },
  {
    id: 'insulated-wagon', title: 'Изотермические вагоны-термосы', titleLines: ['Изотермические', 'вагоны-термосы'],
    count: '100+', image: insulated,
    models: '16-6949, 16-3002-03, 16-1239, 16-6790, 16-6935',
  },
] as const
