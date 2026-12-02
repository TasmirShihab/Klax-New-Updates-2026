/** Every leaf optional, so a locale can ship partially translated. */
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends string ? string : DeepPartial<T[K]>
}
