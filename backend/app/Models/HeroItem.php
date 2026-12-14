<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class HeroItem extends Model
{
    /** Faixas aceitas: o carrossel, as quatro fileiras do mosaico da hero e o antes/depois. */
    public const LANES = ['slide', 'top', 'midLeft', 'midRight', 'bottom', 'before', 'after'];

    /** Faixas de uma imagem só: subir outra substitui a atual. */
    public const SINGLE = ['before', 'after'];

    protected $fillable = ['lane', 'position', 'path', 'title', 'sub', 'alt'];

    protected $appends = ['image_url'];

    /** URL pública da imagem (disco public) — consumida pelo front. */
    protected function imageUrl(): Attribute
    {
        return Attribute::get(fn () => Storage::disk('public')->url($this->path));
    }
}
