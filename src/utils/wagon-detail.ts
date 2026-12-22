import diagram from '../assets/wagon-detail/diagram.png'
import photo from '../assets/wagon-detail/photo.png'
import type { Wagon } from '../types/wagon-catalog'
import { hasWagonSpecValue, wagonDoorSpec, wagonPhoto } from './wagon-catalog'

const categoryPlurals: Record<string, string> = {
  'open-wagon': 'полувагоны',
  'flat-wagon': 'платформы',
  'insulated-wagon': 'вагоны-термосы',
  'tank-container': 'танк-контейнеры',
  'grain-wagon': 'зерновозы',
  hopper: 'хопперы',
  'dump-wagon': 'думпкары',
  'tank-wagon': 'цистерны',
  'covered-wagon': 'крытые вагоны',
}

export function relatedWagonLabel(category: string) {
  return categoryPlurals[category] ?? 'вагоны этой категории'
}

export function isWagonDetailExample(wagon: Wagon) {
  return wagon.is_example && wagon.id === '00000000-0000-4000-8000-000000000001' && wagon.model === '11-7038'
}

export type WagonImage = { src: string; label: string; fit?: 'contain' }

export function wagonGallery(wagon: Wagon): WagonImage[] {
  const mainPhoto = wagonPhoto(wagon)
  const isDiagram = wagon.photo_kind === 'diagram'
  const images: WagonImage[] = mainPhoto ? [{
    src: mainPhoto,
    label: `${isDiagram ? 'Чертёж' : 'Фото'} вагона ${wagon.model}`,
    fit: isDiagram ? 'contain' : undefined,
  }] : []
  if (!isWagonDetailExample(wagon)) return images
  return [
    ...(wagon.photo ? images : [{ src: photo, label: `Фото вагона ${wagon.model}` }]),
    { src: diagram, label: `Чертёж вагона ${wagon.model}`, fit: 'contain' },
  ]
}

export function wagonSpecifications(wagon: Wagon, category: string) {
  const example = isWagonDetailExample(wagon)
  const project: [string, string][] = example ? [
    ['Номер проекта', '7038.00.000'],
    ['Технические условия', 'ТУ У35.2-05763814-069:2008'],
  ] : [['Назначение', wagon.purpose]]
  const specs: [string, string | number | null][] = [
    ['Изготовитель', example ? 'ПАО «Крюковский вагоностроительный завод»' : wagon.manufacturer],
    ['Категория', category],
    ...project,
    ['Грузоподъёмность, т', wagon.capacity],
    ['Объём кузова, м³', wagon.volume],
  ]
  if (example) specs.push(
    ['Масса тары вагона min/max, т', '24,6/26,0'],
    ['Нагрузка статическая осевая, кН (тс)', '230,5 (23,5)'],
    ['Скорость конструкционная, км/ч', 120],
    ['Габарит по ГОСТ', '1-Т'],
    ['База вагона, мм', 13500],
    ['Длина по осям сцепления автосцепок, мм', 18720],
    ['Длина по концевым балкам рамы, мм', 17500],
    ['Ширина максимальная, мм', 3170],
    ['Высота от уровня головок рельсов максимальная, мм', 4535],
    ['Количество осей, шт.', 4],
    ['Модель 2-осной тележки', '18-100'],
    ['Наличие переходной площадки', 'нет'],
    ['Наличие стояночного тормоза', 'есть'],
    ['Внутренняя высота кузова по боковой стене, мм', 3040],
    ['Внутренняя ширина кузова по раме, мм', wagon.body_width],
    ['Внутренняя ширина кузова по гофрам, мм', 2768],
    ['Внутренняя длина кузова, мм', wagon.body_length],
    wagonDoorSpec(wagon, 'Размер дверного проёма в свету, мм'),
    ['Площадь пола, м²', '48,8'],
    ['Год постановки на серийное производство', wagon.year],
    ['Возможность установки буферов', 'нет'],
    ['Срок службы, лет', 32],
  )
  else specs.push(
    wagonDoorSpec(wagon),
    ['Длина кузова, мм', wagon.body_length],
    ['Ширина кузова, мм', wagon.body_width],
    ['Год НП', wagon.year],
  )
  return specs.filter(([, value]) => hasWagonSpecValue(value))
}

export const wagonDetailExampleDescription = [
  'Модель 11-7038 — 4-осный крытый вагон. Предназначен для перевозки тарно-штучных и пакетированных грузов широкой номенклатуры.',
  'С 2014 года в модель 11-7038 внесены существенные изменения, улучшающие потребительские характеристики:\n— перевод из габарита 1-Т в габарит 1-ВМ, что позволяет использовать данную модель на колее 1435 мм;\n— увеличена высота боковой стены вагона;\n— увеличен объём кузова вагона до 161 м³;\n— усилена конструкция пола;\n— решена проблема с намоканием груза в районе дверных проёмов.',
  'Компания «Альфа Рэйл» одна из первых закупила партию вагонов модели 11-7038 с улучшенными характеристиками. На рынке крытых вагонов мало кто может похвастаться одновременно и увеличенным объёмом кузова, и стандартной грузоподъёмностью, что делает данную модель подходящей для большинства грузов, перевозимых в крытых вагонах.',
]
