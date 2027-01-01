using SkiaSharp;
public record Report(string Notes, byte[] Signature, List<byte[]> Photos);
public static class Images
{
    public static Report Read(Evidence e)
    {
        var notes = Rules.Text(e.Notes, "notes", 3000);
        Rules.Check(e.Photos.Count is >= 1 and <= 3, "photos", "Attach one to three photos.");
        return new(notes, Decode(e.Signature, "signature"), e.Photos.Select(p => Decode(p, "photos")).ToList());
    }
    static byte[] Decode(IFormFile? file, string field)
    {
        var sign = field == "signature";
        var error = new Problem(sign ? "Sign in the box." : "Use a valid PNG or JPEG up to 5 MB and 16 megapixels.", field);
        if (file == null || file.Length < 20 || file.Length > (sign ? 1000000 : 5000000)) throw error;
        using var stream = file.OpenReadStream();
        using var codec = SKCodec.Create(stream);
        if (codec == null || codec.EncodedFormat is not (SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Png)
        || codec.FrameCount > 1 || (long)codec.Info.Width * codec.Info.Height > (sign ? 1000000 : 16000000)) throw error;
        using var bitmap = new SKBitmap(new SKImageInfo(codec.Info.Width, codec.Info.Height));
        if (codec.GetPixels(bitmap.Info, bitmap.GetPixels()) != SKCodecResult.Success) throw error;
        if (sign && !bitmap.Pixels.Any(p => p.Alpha > 80 && p.Red < 160)) throw error;
        using var encoded = bitmap.Encode(sign ? SKEncodedImageFormat.Png : SKEncodedImageFormat.Jpeg, 84);
        if (encoded == null || encoded.Size > 8000000) throw error;
        return encoded.ToArray();
    }
}
