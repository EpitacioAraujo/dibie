<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProductController extends Controller
{
    private const PER_PAGE = 12;

    /** Lista pública paginada: só produtos ativos, com busca e filtro por categoria. */
    public function index(Request $request)
    {
        // LOWER + LIKE em vez de ILIKE: o app roda em Postgres e os testes em sqlite.
        $term = '%'.mb_strtolower($request->string('q')).'%';

        return Product::with('images')->where('active', true)
            ->when($request->filled('cat'), fn ($q) => $q->where('cat', $request->string('cat')))
            ->when($request->filled('q'), fn ($q) => $q->where(
                fn ($w) => $w->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(slug) LIKE ?', [$term])
            ))
            ->when($request->boolean('featured'), fn ($q) => $q->where('featured', true))
            ->when(
                in_array($request->input('sort'), ['menor', 'maior'], true),
                fn ($q) => $q->orderBy('price_cents', $request->input('sort') === 'menor' ? 'asc' : 'desc'),
                // novidades (padrão): destaques primeiro, na ordem definida no admin
                fn ($q) => $q->orderByDesc('featured')->orderBy('position'),
            )
            ->orderBy('id')
            ->paginate(max(1, min((int) $request->input('per_page', self::PER_PAGE), 48)));
    }

    /** Categorias em uso, para o filtro do catálogo. */
    public function categories()
    {
        return Product::where('active', true)->distinct()->orderBy('cat')->pluck('cat');
    }

    public function show(string $slug)
    {
        return Product::with('images')->where('slug', $slug)->where('active', true)->firstOrFail();
    }

    /**
     * A arte estampada na caneca 3D. Sai por aqui, e não pelo /storage, porque o
     * three.js desenha essa imagem num canvas: sem os cabeçalhos CORS que só o
     * /api/* recebe, o canvas fica tainted e o WebGL recusa a textura.
     */
    public function art(string $slug)
    {
        $product = Product::where('slug', $slug)->where('active', true)->firstOrFail();

        abort_unless(isset($product->mockup['art']), 404);

        // A URL é estável, mas o arquivo troca quando o admin sobe outra arte:
        // cache curto, nada de immutable.
        return Storage::disk('public')->response($product->mockup['art'], headers: [
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }
}
