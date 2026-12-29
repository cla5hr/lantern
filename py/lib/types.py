"""Names of kinds of objects"""
def _f(): yield
FunctionType = LambdaType = type(_f)
GeneratorType = type(_f())
CodeType = type(_f.__code__)
BuiltinFunctionType = BuiltinMethodType = type(len)
class _C:
    def m(self): pass
MethodType = type(_C().m)
ModuleType = type(__import__("sys"))
NoneType = type(None)
EllipsisType = type(...)
NotImplementedType = type(NotImplemented)
UnionType = type(int | str)
GenericAlias = type(list[int])
class SimpleNamespace:
    def __init__(self, /, **kw): self.__dict__.update(kw)
    def __repr__(self): return "namespace(" + ", ".join(f"{k}={v!r}" for k, v in self.__dict__.items()) + ")"
    def __eq__(self, o): return self.__dict__ == o.__dict__ if isinstance(o, SimpleNamespace) else NotImplemented
    __hash__ = None
class MappingProxyType:
    def __init__(self, m): self._m = m
    def __getitem__(self, k): return self._m[k]
    def __iter__(self): return iter(self._m)
    def __len__(self): return len(self._m)
    def __contains__(self, k): return k in self._m
    def __repr__(self): return f"mappingproxy({self._m!r})"
    def __eq__(self, o): return self._m == o
    def get(self, k, d=None): return self._m.get(k, d)
    def keys(self): return self._m.keys()
    def values(self): return self._m.values()
    def items(self): return self._m.items()
    def copy(self): return self._m.copy()
def new_class(name, bases=(), kwds=None, exec_body=None):
    ns = {}
    if exec_body: exec_body(ns)
    kw = dict(kwds or {})
    return kw.pop("metaclass", type)(name, bases, ns, **kw)
class DynamicClassAttribute(property): pass
