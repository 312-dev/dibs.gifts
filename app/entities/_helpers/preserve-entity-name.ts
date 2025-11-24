type EntityConstructor = new (...args: any[]) => any;

/**
 * Turbopack/SWC minifies class names in production builds. MikroORM relies on
 * stable `constructor.name` values when registering entity metadata, so we
 * defensively re-apply the canonical name at runtime.
 */
export function preserveEntityName<T extends EntityConstructor>(
  ctor: T,
  canonicalName: string
): T {
  if (ctor.name === canonicalName) {
    return ctor;
  }

  const descriptor = Object.getOwnPropertyDescriptor(ctor, 'name');

  if (!descriptor || descriptor.configurable) {
    Object.defineProperty(ctor, 'name', {
      value: canonicalName,
      configurable: true,
    });
    return ctor;
  }

  if (process.env.NODE_ENV !== 'production') {
    console.warn(
      `[preserveEntityName] Unable to set constructor name for ${canonicalName}; ` +
        'MikroORM may break when class names are minified.'
    );
  }

  return ctor;
}
