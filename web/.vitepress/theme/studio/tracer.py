"""Offline teaching subset. User code reaches compile only as a checked and instrumented tree."""
import ast
import json
import sys


def trace_plex(source):
    events, output = [], []
    checks = writes = last = 0
    functions = set()
    allowed = (ast.Module, ast.Assign, ast.AugAssign, ast.If, ast.While, ast.For,
               ast.Break, ast.Continue, ast.Pass, ast.FunctionDef, ast.arguments, ast.arg,
               ast.Return, ast.Expr, ast.Name, ast.Load, ast.Store, ast.Call, ast.Attribute,
               ast.List, ast.Tuple, ast.Constant, ast.Subscript, ast.Slice, ast.BinOp, ast.UnaryOp,
               ast.BoolOp, ast.Compare, ast.And, ast.Or, ast.Not, ast.USub, ast.UAdd,
               ast.Eq, ast.NotEq, ast.Lt, ast.LtE, ast.Gt, ast.GtE, ast.In, ast.NotIn,
               ast.Add, ast.Sub, ast.Mult, ast.Mod, ast.FloorDiv, ast.IfExp)
    filename = 'research.py'
    active = {'line': 1}
    counter = {'ops': 0}

    def reject(text):
        raise ValueError(text)

    def bound(x):
        if type(x) is int and abs(x) > 10 ** 9:
            reject('整数超出研究室的范围')
        if type(x) in (list, tuple, range) and len(x) > 64:
            reject('单个序列最多容纳 64 项')
        if type(x) is str and len(x) > 160:
            reject('文本长度上限为 160 字')
        return x

    def clean(x, depth=0, count=None):
        if count is None:
            count = [0]
        count[0] += 1
        if count[0] > 200 or depth > 5:
            reject('序列过大或出现了循环引用')
        bound(x)
        if type(x) in (list, tuple, range):
            return [clean(v, depth + 1, count) for v in x]
        if type(x) in (bool, str, int) or x is None:
            return x
        reject('请使用整数、布尔值、文本或列表')

    def write(*args):
        line = ' '.join(str(clean(a)) if type(a) in (list, tuple, range) else str(bound(a)) for a in args)
        if len(output) >= 180 or len(line) > 700:
            reject('输出行数或长度超限')
        output.append(line)

    def limited_range(*args):
        return bound(range(*args))

    def calc(op, a, b):
        if type(a) is not int or type(b) is not int:
            reject('算术只支持整数，列表操作请用 append 或 pop')
        if op == 'Add':
            return bound(a+b)
        if op == 'Sub':
            return bound(a-b)
        if op == 'Mult':
            return bound(a*b)
        if op == 'FloorDiv':
            return bound(a//b)
        if op == 'Mod':
            return bound(a%b)
        reject('不支持的运算')

    def mutate(name, sequence, *args):
        nonlocal writes
        if type(sequence) is not list:
            reject('append 与 pop 只支持列表')
        writes += 1
        if name == 'append':
            if len(sequence) >= 64:
                reject('列表已满')
            return sequence.append(*args)
        return sequence.pop(*args)

    library = dict(len=len, abs=abs, min=min, max=max, sum=sum, range=limited_range, print=write)
    env = dict(__builtins__={}, **library)
    methods = ('append', 'pop')

    def valid(name):
        if name.startswith('_') or len(name) > 30:
            reject('变量名请使用 30 字符以内的普通名称')

    def validate(tree):
        nodes = list(ast.walk(tree))
        if len(nodes) > 640:
            reject('程序过长，请分段研究')
        for n in nodes:
            active['line'] = getattr(n, 'lineno', 1)
            if not isinstance(n, allowed):
                reject('研究室仅支持整数、列表、条件、循环、函数及基础运算')
            if isinstance(n, ast.FunctionDef):
                valid(n.name)
                if (n.decorator_list or n.returns or n.args.defaults or n.args.vararg or
                        n.args.kwarg or n.args.kwonlyargs or getattr(n, 'type_params', []) or
                        n.name in library or n.name in functions):
                    reject('请使用无注解、无默认参数的普通函数')
                functions.add(n.name)
            if isinstance(n, ast.arg):
                valid(n.arg)
                if n.annotation:
                    reject('请去掉参数注解')
        parents = {child: n for n in nodes for child in ast.iter_child_nodes(n)}
        for n in nodes:
            active['line'] = getattr(n, 'lineno', 1)
            parent = parents.get(n)
            call = isinstance(parent, ast.Call) and parent.func is n
            if isinstance(n, ast.Constant):
                clean(n.value)
            if isinstance(n, ast.Name):
                valid(n.id)
                if n.id in library or n.id in functions:
                    if not call:
                        reject('内置函数和自定义函数仅允许直接调用')
            if isinstance(n, ast.Call):
                if isinstance(n.func, ast.Name):
                    if n.func.id not in library and n.func.id not in functions:
                        reject('仅可调用 len、range、abs、min、max、sum、print 和自定义函数')
                elif not isinstance(n.func, ast.Attribute):
                    reject('只支持直接调用函数')
            if isinstance(n, ast.Attribute) and (not call or n.attr not in methods):
                reject('列表只允许 append 和 pop，禁止访问对象属性')
            if isinstance(n, ast.AugAssign) and not isinstance(n.target, ast.Name):
                reject('复合赋值请使用单一变量')
            if isinstance(n, ast.Subscript) and isinstance(n.ctx, ast.Store) and isinstance(n.slice, ast.Slice):
                reject('请逐项修改列表')

    def sample(line, local, changed=0, test=None):
        nonlocal last, writes
        last = line
        if len(events) >= 6000:
            reject('已达 6000 步上限，请检查循环条件或减小输入')
        writes += changed
        data = {}
        size = [0]
        for scope in (env, local) if local is not env else (env,):
            for key, val in scope.items():
                if key.startswith('_') or key in library or key in functions:
                    continue
                if len(data) >= 30:
                    reject('变量数超过 30，请缩小实验')
                data[key] = clean(val, count=size)
        depth = 0
        f = sys._getframe(1)
        while f and f.f_code.co_filename == filename:
            depth += 1
            if depth > 28:
                reject('超过 28 层递归，请检查终止条件')
            f = f.f_back
        counter['ops'] += size[0]
        if counter['ops'] > 200000:
            reject('轨迹数据量较大，请分段运行')
        frame = dict(line=line, vars=data, depth=max(0, depth-1), checks=checks, writes=writes,
                     words=size[0], output=len(output))
        if test is not None:
            frame['condition'] = bool(test)
        events.append(frame)
        return test

    def compare(value):
        nonlocal checks
        checks += 1
        return value

    def call(name, *args):
        return ast.Call(func=ast.Name(id=name, ctx=ast.Load()), args=list(args), keywords=[])

    def hook(n, *args):
        return call('_step', ast.Constant(n.lineno), call('_scope'), *args)

    def destinations(n):
        return sum(destinations(v) for v in n.elts) if isinstance(n, (ast.Tuple, ast.List)) else 1

    class Instrument(ast.NodeTransformer):
        def visit_Call(self, n):
            self.generic_visit(n)
            if isinstance(n.func, ast.Attribute):
                return call('_mutate', ast.Constant(n.func.attr), n.func.value, *n.args)
            return n

        def visit_BinOp(self, n):
            self.generic_visit(n)
            return call('_calc', ast.Constant(type(n.op).__name__), n.left, n.right)

        def visit_Compare(self, n):
            return call('_check', self.generic_visit(n))

        def visit_If(self, n):
            self.generic_visit(n)
            n.test = hook(n, ast.Constant(0), n.test)
            return n
        visit_While = visit_If

        def visit_For(self, n):
            self.generic_visit(n)
            n.body.insert(0, ast.Expr(hook(n, ast.Constant(destinations(n.target)))))
            return n

        def visit_FunctionDef(self, n):
            self.generic_visit(n)
            n.body.insert(0, ast.Expr(hook(n)))
            return n

        def visit_Assign(self, n):
            self.generic_visit(n)
            return [n, ast.Expr(hook(n, ast.Constant(sum(destinations(v) for v in n.targets))))]

        def visit_AugAssign(self, n):
            self.generic_visit(n)
            n.value = call('_calc', ast.Constant(type(n.op).__name__),
                           ast.Name(n.target.id, ast.Load()), n.value)
            return [ast.Assign([n.target], n.value), ast.Expr(hook(n, ast.Constant(1)))]

        def visit_Expr(self, n):
            self.generic_visit(n)
            return [n, ast.Expr(hook(n))]

        def visit_Return(self, n):
            self.generic_visit(n)
            return [ast.Expr(hook(n)), n]
        visit_Continue = visit_Return
        visit_Break = visit_Return
        visit_Pass = visit_Return

    try:
        if len(source) > 6000 or source.count('\n') > 150:
            reject('程序上限为 150 行、6000 字符')
        tree = ast.parse(source, filename=filename)
        validate(tree)
        active['line'] = None
        checked = ast.fix_missing_locations(Instrument().visit(tree))
        env.update(_step=sample, _scope=locals, _check=compare, _calc=calc, _mutate=mutate)
        exec(compile(checked, filename, 'exec'), env)
        return dict(frames=events, output=output)
    except BaseException as exc:
        line = getattr(exc, 'lineno', None) or active['line']
        tb = exc.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename == filename:
                line = tb.tb_lineno
            tb = tb.tb_next
        return dict(frames=events, output=output, error=str(exc)[:200], line=line or last or 1)
