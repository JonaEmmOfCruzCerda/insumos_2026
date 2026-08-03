import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get('url');

  if (!imageUrl) {
    return NextResponse.json({ error: 'URL no proporcionada' }, { status: 400 });
  }

  try {
    // Hacemos la petición a SharePoint desde el servidor
    const response = await fetch(imageUrl, {
      headers: {
        // Puedes agregar headers de autorización corporativa aquí si tu SharePoint lo requiere
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
      },
      redirect: 'follow'
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'No se pudo obtener la imagen del recurso' }, { status: response.status });
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const buffer = await response.arrayBuffer();

    // Devolvemos la imagen binaria con su tipo de contenido correcto al cliente
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate'
      },
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}