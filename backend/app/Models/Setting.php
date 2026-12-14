<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $primaryKey = 'key';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = ['key', 'value'];

    protected $casts = ['value' => 'array'];

    /** Todas as configurações como { chave: valor }. Objeto mesmo vazio. */
    public static function asObject(): object
    {
        return (object) static::pluck('value', 'key')->all();
    }
}
