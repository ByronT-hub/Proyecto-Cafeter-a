<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\ResourceCollection;

class ProductoCollection extends ResourceCollection
{
    public function toArray($request)
    {
        return [
            'data' => ProductoResource::collection($this->collection),
        ];
    }
}
